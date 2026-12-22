# 支付与充值架构（Alipay opcpay）

## PAY-OPCPAY-001 统一支付宝（opcpay）极速到账、多站密钥隔离与低资源消耗架构

凡采用 `opcpay`（一人付支付宝接口）实现积分/次数充值的 Web 项目（Cloudflare Workers/Pages + Supabase），默认采用统一的极速到账与低资源开销支付架构（完整实现细则与检查清单见 [`rules/alipay-opcpay-payment.md`](../rules/alipay-opcpay-payment.md)）：

1. **同名环境变量、各站独立密钥**：统一使用 `ALIPAY_API_10` / `20` / `50` / `100` / `500` / `1000`，但每个网站必须在各自 Cloudflare 后台独立配置本站密钥，严禁跨站共用或前端暴露。
2. **原子状态机与幂等键**：数据库侧按用户加咨询锁并持久化 `qr_code`、`pay_url`、`active_at`；购买与核销分别绑定 `<prefix>-p-<orderId>` 与 `<prefix>-c-<orderId>`，重开未过期订单立即刷新 `active_at` 并复用现有码。
3. **实时 `/access` + 权威 `/consume` 快路径**：未过期 `ready` 订单直接查 `/access` 并在权益达标后执行幂等 `/consume` 与原子发分，绕开 `/transactions/query` 的 ~2 分钟后台同步延迟，实现 3–6 秒到账；关页靠 `waitUntil` + 5 分钟 Cron 兜底，未付弃单过期 2 小时后停止后台巡检。
4. **免费版资源护栏**：Worker 内存短缓存已校验 JWT（60s，不超过 `exp - 5s`）、RAM + Cloudflare Edge Cache（30 分钟）双层缓存 `plan()`、阶梯轮询（`3s -> 6s -> 15s`，10 分钟硬停）、付款页零 Realtime 订阅。
5. **极速出码与简洁付款页**：点击充值即并发预取并通过 20s 一次性 `localStorage` 交接；本地 `<canvas>` 用 Q 级容错（25%）+ 居中支付宝 Logo（`17%` 白底 / `14.5%` 图标）约 5ms 直接绘制 480×480 二维码（无圆角描边，480/240/180px 实测 100% 可扫）；打开即显示二维码，不保留多余按钮与闪烁刷新。
6. **变更自动同步**：今后任意项目修改上述支付核心逻辑时，必须同步更新 `engineering-standards` 文档并推送同步，保证多站点规范持续一致。
