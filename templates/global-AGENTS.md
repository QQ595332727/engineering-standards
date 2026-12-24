<!-- engineering-standards:begin -->
## Engineering Standards

任务开始时识别适用的项目锁与 Skill，只读取相关规则。已有合理 DEFAULT 直接采用，不反复询问；MUST 不得静默绕过，关键安全边界必须用代码或运行证据验证。项目未锁定时，新项目使用 `$project-init`，存量项目使用 `$project-onboarding`。完成后判断是否存在经过验证、可跨项目复用的经验；有价值时用 `$standards-evolution` 生成提案，不直接改全局规则。

### 开发前强制门禁：高性能默认红线（PERF-BUDGET-001 · MUST）
无论免费版还是付费版，高性能与最小资源开销均为默认首要目标，且**绝不牺牲用户正常体验与任何安全边界**。完整规范见 `~/.agents/rules/performance-by-default.md`。新增或修改页面、接口、数据库查询/迁移、定时任务、静态资源或长连接时，**写代码前必须先核对 5 项预算**（不达标先改方案再写代码）：
1. 匿名/首屏/切回/空闲请求数（公开页匿名 0 业务 API 且防闪屏，无挂载/切回重复连发，空闲 0 定时轮询）；
2. 热路径跨系统调用数（惰性建连、无循环外部 I/O、无热路径 R2 `{ fresh: true }` / DO 扇出）；
3. 写盘与日志放大（滚动续期按阈值写盘、禁止每请求写审计表或高噪音日志）；
4. 索引、包体与清理闭环（避免 `TEXT::jsonb` 全扫、大图/静态不内联动态包、定时清理在最小权限角色下实测通过）；
5. 体验与安全底线（不闪屏、不降实时性、不破坏旧客户端兼容、私有资源不公开缓存、鉴权/隔离/限流不弱化）。

### 统一支付宝支付架构与自动同步（PAY-OPCPAY-001 · DEFAULT）
采用支付宝 `opcpay` 充值的站点默认复用 `~/.agents/rules/alipay-opcpay-payment.md`（各站独立 Cloudflare `ALIPAY_API_10..1000` 密钥、实时 `/access` + 幂等 `/consume` 3–6 秒到账、Worker JWT 缓存与 Edge Cache、阶梯轮询 + 零 Realtime、点击预取 + 本地 Q 级带 Logo 二维码）。**今后任意站点修改支付核心逻辑时，必须同步更新 `engineering-standards` 对应文档并推送同步。**

### Cloudflare Turnstile 底部预执行与超时回退（AUTH-HUMAN-001 · DEFAULT）
采用 Turnstile 保护的认证与表单页面默认遵循 `~/.agents/rules/turnstile-human-check.md`（脚本 30s / 配置 20s / 挑战 45s–60s 超时 + `retry: auto`、页面底部预执行、表单立即可输入、关键提交按钮验证前禁用通过即解锁、过期锁钮且后台页签不死刷、消费/失败后原地静默重置、公开首页与 SEO 页 0 加载、服务端防重放与限流零弱化）。

### 全站 SEO、GEO（LLM 可读性）与首屏速度默认规范（SEO-GEO-001 · DEFAULT）
所有网站与公开页面默认遵循 `~/.agents/rules/seo-geo-web-vitals.md`（原始 HTML 在 `#root`/主 DOM 内直接预渲染语义内容与唯一 `<h1>` 而非仅放 `<noscript>`、合理长度且关键词前置的标题与描述、无真实评分时用 `Service` 替代 `SoftwareApplication/WebApplication` 且严禁造假分、`robots.txt` 放行 `GPTBot`/`OAI-SearchBot`/`ClaudeBot`/`PerplexityBot`/`Googlebot` 并配 `sitemap.xml` 与 `llms.txt`、首页按需懒加载非首页重组件以达 PageSpeed ≥ 90）。
<!-- engineering-standards:end -->
