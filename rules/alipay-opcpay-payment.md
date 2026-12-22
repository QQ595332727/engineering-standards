# 统一支付宝（opcpay / 一人付）支付架构规范（PAY-OPCPAY-001）

> **跨项目单一事实来源（Single Source of Truth）**：本规范由线上实测与性能优化沉淀而来，适用于采用 Cloudflare Workers / Pages + Supabase + `opcpay`（一人付支付宝接口）的多站点积分充值系统。
>
> **强制自动同步要求**：今后在任意站点修改支付核心逻辑（下单、核对、发分、轮询、缓存、二维码绘制或付款页交互）时，**必须同步更新本仓库的 `rules/alipay-opcpay-payment.md`、`standards/payment.md` 与 `standards/rules.json`，并执行 `npm run sync` 推送到远端**，确保所有项目随时可直接复用最新验证版本。

---

## 一、环境变量与多站隔离（MUST）

1. **统一变量名、独立站点密钥**：各站点统一使用以下环境变量名，但**每个网站必须在各自的 Cloudflare Worker / 服务端后台独立配置属于本站的密钥值，严禁跨站共享或硬编码**：
   - `ALIPAY_API_10`
   - `ALIPAY_API_20`
   - `ALIPAY_API_50`
   - `ALIPAY_API_100`
   - `ALIPAY_API_500`
   - `ALIPAY_API_1000`
2. **服务端强校验**：每次校验套餐（`plan()`）必须核验 `provider_configured === true`、`capability_status === "ENABLED"`、`billing_mode === "QUANTITY"`、`entitlement_rule === "QUOTA"`、`currency === "CNY"`、金额与积分完全匹配服务端档位配置，绝不信任客户端传入的价格或积分。
3. **密钥绝不泄露**：所有 `ALIPAY_API_*` 仅存在于服务端 Worker/后台环境变量中，不得出现在前端包体、接口响应、日志或 Git 仓库内；`OPCPAY_LIMIT` 按用户 ID 限流（默认 `30 requests / 60s`）。

---

## 二、数据库原子状态机（Supabase Postgres · MUST）

每个站点使用独立前缀 schema（如 `<prefix>_opc.orders` 与 `<prefix>_opc.step(op, uid, args)`，`security definer set search_path=''`）：

1. **核心字段**：
   - `id uuid primary key`、`actor uuid not null`、`action_id uuid not null`（`(actor, action_id)` 唯一索引防并发重复建单）
   - `sku text`、`unit text`（`'POINT'`）、`quantity integer`、`price_fen integer`、`reason text`、`callback text`
   - `state text`：`creating | ready | consuming | credited | expired | failed | refunded`
   - `qr_code text`、`pay_url text`（建单成功即持久化，重开未过期订单直接复用，零额外 `/purchase/query` 往返）
   - `expires_at timestamptz`、`active_at timestamptz`、`last_probe timestamptz`、`checked_at timestamptz`、`next_check timestamptz`、`trade_no text`、`payment_id uuid`
2. **并发与幂等保护**：
   - 写路径按 `pg_advisory_xact_lock(hashtextextended('<prefix>-opc-' || uid::text, 0))` 串行化同用户操作。
   - 上游建单幂等键固定为 `<prefix>-p-<orderId>`，核销幂等键固定为 `<prefix>-c-<orderId>`。
   - `op = 'begin'` 复用未过期 `ready` 订单时，**必须同步刷新 `active_at = now()`**，避免重开几分钟前的未过期二维码被直接降频到慢轮询。
   - `op = 'credit'` 原子完成：校验 `state = 'consuming'`、`trade_no` 与回执键一致 → 钱包加分 → 写积分流水 → 写到账记录（返回 `payment_id`）→ 订单置为 `credited` 且 `next_check = null`。
3. **阶梯冷却与弃单短尾**（保护免费版 Postgres 写盘与 Log Ingestion）：
   - `active_age := now() - greatest(o.created_at, coalesce(o.active_at, o.created_at))`
   - 前台 `claim` 冷却：`0–2 分钟` 为 `3 秒`，`2–5 分钟` 为 `6 秒`，`5 分钟以上` 为 `15 秒`。
   - 后台 Cron 兜底（`*/5 * * * *`，单次最多批处理 8 笔，`consuming` 优先）：
     - `state = 'consuming'`：每 `2 分钟` 持续重试直到核销发分成功，**永不提前放弃，绝不丢单**。
     - 未付款订单（`state <> 'consuming'`）：超过 `coalesce(expires_at, created_at + 30 min) + 2 hours` 后将 `next_check` 置为 `null` 停止巡检（替代 48 小时百次空转，压减 90%+ 无效写盘与日志）。

---

## 三、3–6 秒极速到账路径（Worker 后端 · MUST）

1. **实时 `/access` + 权威 `/consume` 快路径**：
   - `opcpay` 的 `/transactions/query` 仅读取约 2 分钟一次的后台同步，不能作为前台主路径。
   - 对未过期的 `ready` 订单，`reconcile()` 直接调用 `POST /access`（实时反映支付宝权益余量）；当 `requires_consumption === true && access_granted === true && quota_unit === o.unit && remaining >= o.quantity` 时，立即推进 `paid`（`ready -> consuming`）并调用幂等 `POST /consume`，确认 `status === "SUCCEEDED" && confirmed === true && consumed === o.quantity` 后立即 `credit` 发分。
   - 对已过期订单、退款判定或 `consuming` 断网恢复，继续走 `/transactions/query` 与 `/consumption` 兜底，确保零重复发分、零未付发分。
2. **关页兜底**：
   - 首次建单成功后通过 `context.waitUntil` 触发有界后台探针（约 `5.5s`、`21s` 各查一次），覆盖“付完立刻关网页”场景；更晚到账由 `*/5 * * * *` Cron 兜底。
3. **两级缓存压低延迟与免费版消耗**：
   - **JWT 鉴权短缓存**：Worker 内存缓存已通过 Supabase `/auth/v1/user` 校验的合法 3 段式 JWT（TTL `60 秒`，且不超过 `exp - 5s`，上限 500 条），同一用户付款全程仅调用 **1 次** Supabase Auth（立省 50% Auth 请求与日志）；数据库写入 RPC 仍实时核查 `auth.users` 封禁/删除状态。
   - **套餐 `plan()` 双层缓存**：Worker 内存（10 分钟）+ Cloudflare Edge Cache `caches.default`（30 分钟，缓存键使用 `tierAmount + secret` 的 SHA-256 哈希，换密钥立即失效），避免冷节点每次白等 ~1.5 秒上游 `/capabilities` + `/product`。

---

## 四、极速出码与统一付款页交互（前端 · DEFAULT）

1. **点击即并行预取 + 跨标签页零延迟交接**：
   - 在充值入口页（如个人中心/定价页）挂载时仅预热 API 域名的 `<link rel="preconnect">` 与付款页代码块缓存（**0 业务 API 请求**）。
   - 用户明确点击「充值积分」按钮瞬间，用内存中现成 `access_token` 并发发起 `op: "buy"` 下单请求，同时打开付款页；通过同源 `localStorage` + `storage` 事件进行**一次性短时交接（有效期 <= 20 秒，绝不复用陈旧旧码）**，把新标签页冷启动时间与上游建单完全重叠。
   - 付款页直接透传已加载的 `accessToken` 发起首单（遇 `401` 自动 `getSession()` 刷新重试一次），不重复串行查会话。
2. **纯本地 ~5ms 秒画带支付宝居中 Logo 的高清二维码**：
   - 不等待 `mobilecodec.alipay.com` 远端图片下载，直接用接口返回的 `pay_url` 在本地 `<canvas>` 绘制 480×480 PNG：
     - 容错级别 **`Q`（25% 容错）**、`margin: 2`（比 H 级点阵更粗大、手机更易扫）。
     - 中间叠加纯白圆角底衬（宽占比 `17%`，面积仅 `2.89%`，远低于 25% 容错预算）与居中支付宝图标（宽占比 `14.5%`，图标存为 `public/alipay-qr-logo-v1.png` 并配置 `Cache-Control: public, max-age=31536000, immutable`）。
     - 二维码图片本身**不加圆角、不加描边**；合成为单张 PNG `dataURL`，手机长按保存也保留居中图标。
   - 仅当接口极少数情况未返回 `pay_url` 时回退显示 `qr_code` 远端图。
3. **简洁克制的付款页 UI 与低耗轮询**：
   - 打开付款页**直接展示二维码**（无需点击再生成）。
   - 页面仅展示：标题「支付宝付款」、金额 `￥<amount>`、套餐标签与 `到账 <points> 积分`、二维码、底部提示「目前仅支持支付宝自动到账 / 其他付款方式（微信/银行卡）请 联系客服」。
   - **不展示**：微信/旧收款码切换、「无需填写付款备注」、「打开支付宝付款」按钮、倒计时文字、以及正常轮询期间持续闪烁的「查询到账状态」按钮（仅在 10 分钟自动停止轮询或网络 `pending` 异常时才显示静止手动核对按钮）。
   - **前端零 Realtime 订阅**：前台轮询按服务端 `retryAfterMs` 推进（首检 `3s`，`0–2m` 每 `3s`，`2–5m` 每 `6s`，`5–10m` 每 `15s`，满 `10 分钟`硬停止且切标签页不续期、不绑 `focus`）；返回 `credited` 时优先用响应内 `paymentId` 内存广播到账通知，省去额外查询通知表。

---

## 五、必测验证清单（MUST）

每次接入或修改支付逻辑，交付前必须通过：
1. 自动化 Worker/Miniflare 集成测试：未登录/篡改参数拒绝、SKU/金额校验、旧 SKU 过期显式确认、`consume` 断网超时幂等恢复、多档位独立密钥隔离、JWT 缓存生效、关页后台 `waitUntil` 结算。
2. 二维码扫码解码测试：使用真实 `pay_url`（~146 字符）叠加居中图标后，在 `480×480`、`240×240`、`180×180` 三档尺寸均被 `jsQR` 100% 精准解码。
3. 免费版资源预算复核：付款页 0 Realtime 连接、60s 内同用户多次轮询仅 1 次 Supabase Auth、未付弃单 2 小时后停止 Cron 写入。
