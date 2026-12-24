# Changelog

本项目遵循语义化版本。规范含义或默认行为的破坏性变化升级主版本；兼容的新规则、Skill 或工具升级次版本；不改变规范含义的修正升级补丁版本。

## 0.7.2 - 2026-12-24

- 完善 `PERF-BUDGET-001`（`rules/performance-by-default.md` 第 8 条与 `standards/performance.md`）：固化「用户积分余额与额度快照的分层缓存、跨缓存本地同步与拦截前静默复核」默认标准——常规打开/刷新/切回/空闲保持 5 分钟本地缓存（0 额外请求），任意入口更新余额时 0 请求同步内存与 `sessionStorage` 快照，仅在即将触发「积分不足」拦截前静默向服务端复核 1 次真实余额，兼顾极低服务器开销与充值/后台加分后零误拦截。

## 0.7.1 - 2026-12-24

- 结合四站 Ahrefs Site Audit 实战复盘，增强 `SEO-GEO-001`（`rules/seo-geo-web-vitals.md` 与 `standards/seo-geo.md`）：补充零孤岛页门禁（`sitemap.xml` 全量 URL 必须有静态 HTML 内链可达）、元描述统一规范至 105–150 字符与英文标题 ≤ 60 字符、禁止全站大面积链接 non-canonical 别名及 `www.` 强制 301/308 跳转主域、教程页补齐 `Article` Schema 与机器可读日期、`TechArticle` 不直接挂载 `breadcrumb`、HTML 严禁 `Cache-Control: no-transform`（避免禁用 Cloudflare Brotli/Gzip 压缩）及公开 SSR 全局配置采用 SWR 短缓存防 TTFB 抖动。

## 0.7.0 - 2026-12-24

- 新增通用 DEFAULT 规则 `SEO-GEO-001`（`standards/seo-geo.md`、`policies/security.yaml#/seoGeo` 与 `rules/seo-geo-web-vitals.md`），将经多站 SEO/LLM 审查沉淀的最佳实践固化为所有网站与公开页面的默认开发标准：原始 HTML 在 `#root`/主 DOM 内直接预渲染语义内容与唯一 `<h1>`（严禁仅放 `<noscript>`）、标题与元描述长度完整且防覆盖、无真实评分时以 `@type: Service` 替代 `SoftwareApplication/WebApplication` 且严禁捏造假分、`robots.txt` 显式放行 `GPTBot` 等主流 AI/搜索爬虫并配套 `sitemap.xml` 与 `llms.txt`、首页严禁同步打包非首页重型工具包以达成 PageSpeed ≥ 90。
- 在 `templates/global-AGENTS.md` 中同步登记 `SEO-GEO-001` 规范入口。

## 0.6.0 - 2026-12-23

- 新增通用 DEFAULT 规则 `AUTH-HUMAN-001`（`standards/authentication.md`、`policies/authentication.yaml#/humanVerification` 与 `rules/turnstile-human-check.md`），沉淀经斑马个人收款通验证的 Cloudflare Turnstile 页面底部预执行与超时回退规范：脚本加载 30s / 配置与校验请求 20s / 整体挑战 45s–60s 超时、`retry: auto`（`retry-interval: 4000`）与交互延展、表单立即可输入 + 底部预执行 + 关键提交按钮验证前禁用通过即解锁、Token 过期即清空锁钮且后台页签零死刷（切回前台过期才 `reset()`）、消费/失败后原地静默重置、公开页 0 加载、服务端 `siteverify` 与防重放零弱化，以及 Android 原生 `PlatformView` 懒挂载模式。
- 在 `templates/global-AGENTS.md` 中同步登记 `AUTH-HUMAN-001` 规范入口。

## 0.5.0 - 2026-12-22

- 新增通用 DEFAULT 规则 `PAY-OPCPAY-001`（`standards/payment.md` 与 `rules/alipay-opcpay-payment.md`），沉淀经线上验证的支付宝（`opcpay`）多站统一支付架构：各站独立 Cloudflare `ALIPAY_API_10..1000` 密钥、数据库原子状态机与 `active_at` 活跃窗口刷新、实时 `/access` + 幂等 `/consume` 3–6 秒极速到账、Worker 60s JWT 校验缓存与 Edge Cache 套餐缓存、阶梯轮询与零 Realtime 占用、2 小时弃单巡检短尾、点击并行预取及本地 Q 级容错带居中支付宝 Logo 二维码绘制。
- 在全局受管理规则模板 `templates/global-AGENTS.md` 中固化「支付逻辑改动自动同步至 `engineering-standards`」机制，方便多站点直接复用。

## 0.4.0 - 2026-12-17

- 新增通用 MUST 规则 `PERF-BUDGET-001`（高性能默认架构与开发前资源预算门禁）及共享规则文档 `rules/performance-by-default.md`，明确免费版与付费版均以高性能为首要目标，且绝不牺牲用户体验与安全边界。
- 升级 `scripts/es.mjs`：新增 `rules/` 同步、`auto-sync` 跨工具与多项目受管理区块自动同步（支持 `--pull` 干净工作区 fast-forward 拉取、Windows 系统代理自动识别、校验门禁与结构化日志）。
- 新增 `scripts/setup-auto-sync.ps1`（Windows 定时自动同步任务管理脚本）与 MIT `LICENSE`，完善开源与多 AI 工具协作文档。
- 修复已与仓库源一致的 Skill 在重复同步时误报冲突的问题，并补充跨工具自动同步与自定义规则保留的端到端测试。

## 0.3.0 - 2026-12-05

- 新增 MUST 规则 `AUTH-VERIFY-001`，明确图片/字符验证码、邮箱/短信 OTP、TOTP/手机验证器等低熵验证值必须由服务端原子限制失败次数和验证速率。
- 默认连续失败上限为 5 次；换图、重发、新挑战、换 IP 或 TOTP 时间步滚动不得清除可绕过的主体级累计预算，并要求安全退避或恢复路径。
- 扩展项目能力识别、认证 Skill、机器可读 policies、权威来源核实记录、契约测试与存量项目接入端到端验证。

## 0.2.0 - 2026-12-02

- 按用户明确要求，将已存在的 Gmail 别名格式化独立为 DEFAULT 通用规则 `INPUT-EMAIL-GMAIL-001`，不改变既有 policy、参考函数或账号匹配一致性 MUST。
- 新增独立规范正文、域名边界/等价组合/幂等及规则契约测试；旧项目锁不自动升级，业务代码和历史账号不自动迁移。
- 端到端升级测试读取当前 VERSION，继续验证未升级项目保持旧锁。

## 0.1.1 - 2026-12-02

- 明确 `project-onboarding` 必须从 Skill 自身目录调用包装器，避免在目标项目中错误查找 `scripts/onboard.mjs`。
- 增加从任意存量项目目录执行接入、只读审计和 dry-run 的端到端回归测试。

## 0.1.0 - 2026-12-02

- 建立完整规则模型、核心安全与交付规则、机器可读 policies 和引用校验。
- 提供七个 Skills，包括存量项目使用的 `project-onboarding`。
- 提供无第三方运行时依赖的 `es` CLI：诊断、安装、接入、审计、检查、同步、升级、回滚和卸载。
- 加入两个隔离项目的接入、DEFAULT 覆盖、MUST 拒绝、重复运行、升级与回滚端到端测试。
- 提供 GitHub Actions、演进提案流程、安装/使用/维护/回滚文档。
