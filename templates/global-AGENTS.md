<!-- engineering-standards:begin -->
## Engineering Standards

任务开始时识别适用的项目锁与 Skill，只读取相关规则。已有合理 DEFAULT 直接采用，不反复询问；MUST 不得静默绕过，关键安全边界必须用代码或运行证据验证。项目未锁定时，新项目使用 `$project-init`，存量项目使用 `$project-onboarding`。完成后判断是否存在经过验证、可跨项目复用的经验；有价值时用 `$standards-evolution` 生成提案，不直接改全局规则。

### 开发前强制门禁：高性能默认红线（PERF-BUDGET-001 · MUST）
无论免费版还是付费版，高性能与最小资源开销均为默认首要目标，且**绝不牺牲用户正常体验与任何安全边界**。完整规范见 `~/.agents/rules/performance-by-default.md`。新增或修改页面、接口、数据库查询/迁移、定时任务、静态资源或长连接时，**写代码前必须先核对 5 项预算**（不达标先改方案再写代码）：
1. 匿名/首屏/切回/空闲请求数（公开页匿名 0 业务 API 且防闪屏，无挂载/切回重复连发，空闲 0 定时轮询，余额/额度 5 分钟本地缓存 + 跨缓存同步 + 仅拦截前静默复核 1 次）；
2. 热路径跨系统调用数（惰性建连、无循环外部 I/O、无热路径 R2 `{ fresh: true }` / DO 扇出）；
3. 写盘与日志放大（滚动续期按阈值写盘、禁止每请求写审计表或高噪音日志）；
4. 索引、包体与清理闭环（避免 `TEXT::jsonb` 全扫、大图/静态不内联动态包、定时清理在最小权限角色下实测通过）；
5. 体验与安全底线（不闪屏、不降实时性、不破坏旧客户端兼容、私有资源不公开缓存、鉴权/隔离/限流不弱化）。

### 统一支付宝支付架构与自动同步（PAY-OPCPAY-001 · DEFAULT）
采用支付宝 `opcpay` 充值的站点默认复用 `~/.agents/rules/alipay-opcpay-payment.md`（各站独立 Cloudflare `ALIPAY_API_10..1000` 密钥、实时 `/access` + 幂等 `/consume` 3–6 秒到账、Worker JWT 缓存与 Edge Cache、阶梯轮询 + 零 Realtime、点击预取 + 本地 Q 级带 Logo 二维码）。**今后任意站点修改支付核心逻辑时，必须同步更新 `engineering-standards` 对应文档并推送同步。**

### Cloudflare Turnstile 底部预执行与超时回退（AUTH-HUMAN-001 · DEFAULT）
采用 Turnstile 保护的认证与表单页面默认遵循 `~/.agents/rules/turnstile-human-check.md`（脚本 30s / 配置 20s / 挑战 45s–60s 超时 + `retry: auto`、页面底部预执行、表单立即可输入、关键提交按钮验证前禁用通过即解锁、过期锁钮且后台页签不死刷、消费/失败后原地静默重置、公开首页与 SEO 页 0 加载、服务端防重放与限流零弱化）。

### 全站 SEO、GEO（LLM 可读性）与首屏速度默认规范（SEO-GEO-001 · DEFAULT）
所有网站与公开页面默认遵循 `~/.agents/rules/seo-geo-web-vitals.md`（原始 HTML 在 `#root`/主 DOM 内直接预渲染语义内容与唯一 `<h1>` 而非仅放 `<noscript>`、元描述 105–150 字符、有限免费试用的付费工具严禁在 title/H1 宣称免费工具、T1 核心页单一 JSON 数据源配对比表与 ≥ 6 条 FAQ、语义化多栏页脚同步预渲染且全为 200 OK 可索引规范链接、无真实评分时用 `Service` 替代 `SoftwareApplication`、`robots.txt` 放行主流 AI 爬虫并配 `sitemap.xml`/`llms.txt`/`llms-full.txt`、HTML 禁设 `no-transform` 且首页按需懒加载以达 PageSpeed ≥ 90）。

### 免费额度防恶意消耗与反薅羊毛（ABUSE-QUOTA-001 · DEFAULT）
提供有真实上游成本的免费额度或拉新奖励的站点默认遵循 `~/.agents/rules/free-quota-anti-abuse.md`（边缘 Bot 防护 + SHA-256 哈希四层风控 + 游客同网段日共享总池 + 登录阶梯人机挑战与短期次数通行证 + 仅当前可用余额 > 0 豁免验证 + 60 秒滚动分钟限速配倒计时原地重试且绝不静默转扣余额 + 上游状态未知不盲返还不跨商重提 + 拉新使用后冷静复核与后台 Top 消耗监控）。

### 管理后台独立二次验证、零轮询封禁与注册状态边界（AUTH-ADMIN-MFA-001 · DEFAULT）
包含管理后台、封禁/删除或两步注册的站点默认遵循 `~/.agents/rules/admin-mfa-and-account-lifecycle.md`（管理员普通前台免 2FA、进入后台与全部管理员 RPC 强制数据库级联校验 TOTP 2FA、AES-256-GCM+AAD 存密与 20 条 HMAC 一次性恢复码、零前端轮询封禁即时踢出、两步注册未设密不视为已注册、废弃域名全仓清零）。

### 跨项目统一 Web UI 与跨工具流转门禁（UI-CONSISTENCY-001 · DEFAULT）
Web 工具站、SaaS 与管理后台默认遵循 `~/.agents/rules/ui-interaction-standards.md`（14px 主体字号、标题说明单行底对齐/换行自动顶对齐、移动端窄屏收起长用户名防横滚、统一 Toast 与跨浏览器防裁切拾色器、多文件追加上传、iframe 锁滚撑高与后台左侧固定导航、结果页「继续处理」新标签页透传并配套新工具上线必检流转清单脚本）。

### 全局国际化与多语言 SEO / GEO 最高规范（INTL-GLOBAL-001 · MUST）
所有面向公开用户的多语言站点及**今后全部新功能开发与功能维护**必须严格遵循 `~/.agents/rules/i18n-global-standards.md`（独立规范小写语种 URL 前缀、严禁按 IP/浏览器语言强制跳转、零硬编码界面文案且同步补全全部已上线语种、非默认语种按需懒加载满足 `PERF-BUDGET-001`、每页精确 `<html lang>` + 自指 Canonical + 全量双向 `hreflang`/`x-default` + 本地化 JSON-LD + `<sitemapindex>` 分语种 Sitemap、**GEO 同步国际化**：为各语种生成本地化 `/<prefix>/llms.txt` 与 `/<prefix>/llms-full.txt` 并在根 `llms.txt` 与 HTML `<head>` 互链、发布前必过自动化 `check-i18n` 门禁且上线后真实浏览器多语种验收）。

### Cloudflare 边缘防护、防 WAF 绕过与防刷账单硬红线（CF-WORKER-001 · MUST）
所有 Cloudflare Worker/Pages 与按量计费站点必须遵循 `~/.agents/rules/cloudflare-edge-defense.md`：Wrangler 配置显式写明 `"workers_dev": false` 与 `"preview_urls": false`（防重新部署复活）、前端与 Turnstile/CORS 白名单零 `*.workers.dev`/`*.pages.dev` 残留、临时测试 Worker 用完即删、WAF 匹配 UA/路径一律 `lower(...)` 并边缘拦截 `/.env`/`/wp-login.php` 等蜜罐、放行主流搜索与 AI 搜索引用爬虫（`OAI-SearchBot`/`Claude-SearchBot`/`PerplexityBot` 及中文站 `Baiduspider`）并拦截零转化垃圾爬虫（拦 `headlesschrome` 必加 `and not cf.client.bot`）、静态站禁挂全局 410 `_middleware`、Cache Rules 精准忽略无意义 Query String（排除 `/api/*` 与 `?ref=`/`?tab=`）、上游付费 API 坚持预付费硬封顶与服务端熔断。
<!-- engineering-standards:end -->
