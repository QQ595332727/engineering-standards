# Changelog

本项目遵循语义化版本。规范含义或默认行为的破坏性变化升级主版本；兼容的新规则、Skill 或工具升级次版本；不改变规范含义的修正升级补丁版本。

## 0.11.0 - 2027-01-02

- **升级强化 `CF-WORKER-001` 并新增共享细则 `rules/cloudflare-edge-defense.md`（同步更新 `policies/security.yaml#/cloudflare`、`standards/rules.json`、`templates/global-AGENTS.md`、`tests/standards.test.mjs`）**：
  - 补全服务端 Turnstile `hostname` 与 CORS `Origin` 仅放行正式自定义生产域名（清理 `*.pages.dev`/`*.workers.dev` 与跨站遗留域名）；
  - 明确 Cloudflare WAF 匹配 UA/路径强制使用 `lower(...)` 防大小写穿透，以及非 WordPress/PHP 站点边缘 Block 蜜罐路径；
  - 明确区分 AI 搜索引用爬虫（放行 `OAI-SearchBot`/`Claude-SearchBot`/`PerplexityBot` 及中文站 `Baiduspider`）与高耗零转化爬虫，拦截 `headlesschrome` 必须附带 `and not cf.client.bot`，静态站禁挂全局 410 `_middleware`；
  - 明确 Cache Rules 精准忽略无意义 Query String（必须排除 `/api/*`、`?ref=`、`?tab=` 等业务参数路由）及上游付费 API 预付费硬封顶与熔断防线。

## 0.10.0 - 2027-01-02

- **新增 MUST 规则 `CF-WORKER-001`（`standards/rules.json`、`policies/security.yaml#/cloudflare`、`standards/INDEX.md`、`templates/global-AGENTS.md`、`tests/standards.test.mjs`）**：
  - 强制所有生产 Cloudflare Worker（API、队列消费者、Cron、重定向 Worker）在 Wrangler 配置文件中显式声明 `"workers_dev": false` 与 `"preview_urls": false`，防止通过 `*.workers.dev`、Preview URL 或 Version URL 绕过自定义域名 WAF；
  - 明确前端严禁保留 `*.workers.dev` 兜底地址，临时测试 Worker 用完即删。

## 0.9.0 - 2027-01-02

- **新增最高级别通用 MUST 规则 `INTL-GLOBAL-001`（`rules/i18n-global-standards.md`、`standards/i18n.md`、`policies/security.yaml#/i18nGlobal`、`standards/rules.json`、`templates/global-AGENTS.md`）**：
  - 固化全局国际化与 **SEO / GEO 双国际化** 最高红线：今后全部新功能开发与功能维护必须零硬编码文案并同步补全所有已上线语种；
  - 规定独立可抓取的小写语种 URL 前缀、严禁按 IP/`Accept-Language` 强制跳转、仅允许可关闭推荐条与无损路径语言切换器；
  - 规定非默认语种词典按需懒加载（对齐 `PERF-BUDGET-001`）、`<html lang>` + 自指 Canonical + 双向 `hreflang`/`x-default` + 本地化 JSON-LD + `<sitemapindex>` 分语种 Sitemap；
  - 明确**多语言 GEO（LLM 引用可读性）国际化**：为各非默认语种独立生成本地化 `/<prefix>/llms.txt` 与 `/<prefix>/llms-full.txt`，根 `/llms.txt` 建立全语种索引并在 HTML `<head>` 输出 `type="text/plain"` 发现链接、`robots.txt` 跨语种放行主流 AI 爬虫；
  - 配套自动化 `check-i18n` 构建门禁与上线后多语种真实浏览器抽检，并新增契约单测 `tests/standards.test.mjs`。

## 0.8.0 - 2026-12-25

- **升级融合 `SEO-GEO-001`（`rules/seo-geo-web-vitals.md`、`standards/seo-geo.md`、`policies/security.yaml#/seoGeo`、`standards/rules.json`）**：
  - 统一 `rules.json` 与 `rules/seo-geo-web-vitals.md` 的元描述长度口径为 `105–150 字符` 并修正章节编号；
  - 细化「诚实标题与试用额度分离」：有限每日免费试用的付费工具，`<title>` 与 `<h1>` 严禁冠以「免费工具」，仅在元描述与正文如实说明试用额度并配套自动门禁；
  - 新增「竞品对标驱动的 T1 核心页内容矩阵与单一 JSON 数据源」（驱动前端 Meta、静态预渲染、`llms.txt`/`llms-full.txt` 与自动化巡检，含规格摘要、语义对比表 `<table>`、三步流程与 ≥ 6 条真实 FAQ）；
  - 新增「语义化多栏页脚（Curated Mega Footer）」规范：左侧 2 句品牌实体定位 + 右侧 3–5 列精选核心导航（约 25–45 个 `200 OK` 可索引规范链接，同步写入静态预渲染 HTML，禁止链向 `noindex`/重定向别名，同页子入口用 `#hash` 防重复抓取）。
- **新增通用 DEFAULT 规则 `ABUSE-QUOTA-001`（`rules/free-quota-anti-abuse.md`、`standards/rate-limiting.md`、`policies/rate-limits.yaml#/freeQuotaAbuse`）**：沉淀五层免费额度防恶意消耗架构——边缘 Bot 防护、SHA-256 哈希四层风控、游客同网段日共享总池（不反向污染个人计数）、登录用户阶梯动态人机挑战 + 短期次数通行证、**仅当前可用付费余额 > 0 豁免验证（余额归零即恢复，杜绝微额充值买永久免验）**、单功能 60 秒滚动限速配倒计时原地重试且绝不静默转扣余额、上游状态未知不盲返还不跨商重提并带无敏感诊断码，以及拉新延迟冷静复核与后台 Top 消耗监控。
- **新增通用 DEFAULT 规则 `AUTH-ADMIN-MFA-001`（`rules/admin-mfa-and-account-lifecycle.md`、`standards/authentication.md`、`policies/authentication.yaml#/adminMfa`）**：沉淀管理后台独立 TOTP 2FA（普通前台免打扰、后台与全部管理员 RPC 由数据库权限函数级联强校验、AES-256-GCM+AAD 存密、抗时间步重放、20 条 HMAC-SHA256 一次性恢复码与丢机安全解绑）、零额外前端轮询的账号封禁即时失效方案、两步注册（验证码 → 设密码）真实完成态边界，以及废弃域名全仓清理守则。
- **新增通用 DEFAULT 规则 `UI-CONSISTENCY-001`（`rules/ui-interaction-standards.md`、`standards/ui-ux.md`、`policies/security.yaml#/uiUx`）**：沉淀跨项目统一 Web UI 与交互基线——`14px` 主体字号、标题说明单行底对齐/换行自动顶对齐、移动端窄屏收起长用户名防横滚、刷新自动定位侧边栏当前分类、全站统一 Toast（频控倒计时原地重试 / 余额拦截附操作按钮）、单一拾色器与跨 Chrome/Edge/Firefox 视口防裁切浮层、多文件追加上传、iframe 锁滚撑高防回车跳动、管理后台左侧固定导航，以及跨工具「继续处理」新标签页透传与新增工具上线必检清单自动化门禁。
- 同步更新 `standards/INDEX.md`、`templates/global-AGENTS.md` 与契约单测 `tests/standards.test.mjs`。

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
