# 全站 SEO、GEO（LLM 可读性）与首屏性能默认规范（SEO-GEO-001）

> **跨项目单一事实来源（Single Source of Truth）**：本规范适用于所有面向公网的 Web 站点与落地页，默认作为所有网站与公开页面的开发与验收基线。目标是在**保持用户可见页面极度简洁**的前提下，确保搜索引擎、AI 检索爬虫（LLM）和 PageSpeed 均达到高质量标准。

---

## 一、首屏无 JS 语义预渲染（MUST / DEFAULT，解决“仅启用 JS 才能加载”）

1. **禁止空壳 `<div id="root"></div>`**：
   - 所有可索引的公开页面（首页、产品/工具落地页、文档/定价/FAQ 页、合规说明页），构建产物或服务端响应的原始 HTML **必须在 `<div id="root">...</div>`（或页面主语义 DOM）内直接包含首屏语义内容**（唯一 `<h1>`、核心定位摘要、结构化事实 `<dl>`、核心功能/FAQ 与内链 `<nav>`）。
   - **严禁只把 SEO/GEO 内容塞进 `<noscript>` 标签而把 `<div id="root">` 留空**：大量 AI/LLM 爬虫与静态分析工具会忽略或剥离 `<noscript>`，导致页面被误判为空白页。
2. **React/SPA 无缝接管与视觉简洁**：
   - SPA 客户端脚本启动执行 `createRoot(root).render(...)` 时自动无缝替换预渲染骨架，用户正常访问时不会看到多余的 SEO 文本，同时显著改善无 JS 爬虫可读性与 FCP/LCP 首屏感知。

---

## 二、唯一主标题与清晰的标题层级（H1 / H2 / H3）

1. **每页有且仅有 1 个主标题 `<h1>`**：
   - 无论是静态原始 HTML 还是客户端渲染后的 DOM，每个公开页面均须包含**且仅包含 1 个语义明确的 `<h1>`**，准确概括当前页面主题并置于主体内容最上方。
   - 严禁缺失 `<h1>`、多个 `<h1>` 或把次要模块标题标为 `<h1>` 而把顶部主横幅标为 `<h2>`。
2. **语义递进**：页面其余区块按 `<h2>`、`<h3>` 依次组织，避免跨级跳跃。

---

## 三、标题（`<title>`）、元描述（`<meta name="description">`）与诚实表述

1. **长度与关键词前置**：
   - **标题 `<title>`**：中文站建议 **22–34 个汉字**（英文严格控制在 **≤ 60 字符**），把最核心的品牌/功能搜索词放在最前面，避免过短（< 18 字）或过长被搜索结果截断。
   - **元描述 `<meta name="description">`**：统一规范在 **105–150 字符**（避免 Ahrefs 等审计工具的 `< 100` 过短或 `> 160` 过长告警），简明说明核心价值、运行方式与隐私保障。
2. **禁止脚本意外覆盖**：
   - 构建脚本合并路由元数据时，严禁用子目录/工具清单的短文案覆盖首页或核心落地页的完整 `<title>` 与 `<meta name="description">`。
3. **诚实标题与试用额度分离原则（Honest Title vs. Trial Quota）**：
   - 纯免费、无付费门槛的本地/公开工具可在标题中强调「在线免费 / 纯本地运行 / 隐私保护」；
   - **仅提供有限每日免费试用额度、超额或批量需付费的能力，`<title>` 与 `<h1>` 严禁冠以「免费工具 / 永久免费」误导用户**；应将每日免费试用额度与计费说明如实写入 `<meta name="description">` 及页面正文规格区，并通过构建后自动化脚本拦截标题违规词。

---

## 四、竞品对标的核心落地页内容矩阵与单一数据源（T1 Content & Single Source of Truth）

1. **单一数据源（SSOT）**：
   - 核心业务落地页（T1 页面）的标题、描述、H1、卖点、规格表、对比表、使用步骤、适用场景与 FAQ 应集中维护在单一结构化 JSON 数据源中，同时驱动前端 `<head>` 元数据、构建期静态预渲染 HTML、`llms.txt` / `llms-full.txt` 与自动化验收脚本，杜绝多处文案漂移。
2. **竞品对标与高引用度内容模块**：
   - 上线或重构核心落地页时，参考搜索引擎前排结果覆盖的真实长尾词与用户高频痛点，为每个核心落地页提供以下易被搜索引擎和 LLM 直接引用的结构化块：
     - **核心规格摘要区**（额度、输入限制、输出格式、处理方式）；
     - **语义对比表（`<table>`）**（例如免费/付费、不同档位或与传统方式对比，LLM 摘要引用率极高）；
     - **三步操作流程**（配套 `HowTo` Schema）；
     - **典型适用场景清单**；
     - **≥ 6 条直击真实疑问的 FAQ**（配套 `FAQPage` Schema）。

---

## 五、结构化数据（JSON-LD）合规与零造假

1. **严禁捏造虚假评分或评论**：
   - 绝不得为了应付工具提示而编造 `aggregateRating` 或 `review`（会触发搜索引擎垃圾内容处罚）。
2. **消除 `SoftwareApplication` 缺评分报错**：
   - 在站点没有真实可核验的用户评分/评论数据时，**禁止输出带 `offers` 却无 `aggregateRating`/`review` 的 `@type: "SoftwareApplication"` 或 `@type: "WebApplication"` 节点**。
   - 统一改用合规且富含语义的 `@type: "Service"`（搭配 `provider`、`serviceType`、`areaServed`、`availableChannel`、`hasOfferCatalog`），配合 `Organization`、`WebSite`、`ItemList`、`HowTo`、`FAQPage`、`BreadcrumbList`，既能让 Google 与 LLM 准确理解业务与计费，又实现 JSON-LD 零报错、零造假。
3. **教程/文章与技术文档 Schema 严谨性**：
   - 教程、指南、博客类公开页必须包含 `@type: "Article"` 及机器可读的 `datePublished`、`dateModified`、`author`、`publisher`、`mainEntityOfPage`，提升 AI 机器可读性得分；
   - `TechArticle` / `Article` 节点不得直接挂载 `breadcrumb` 属性（Schema.org 仅允许 `WebPage` 挂载 `breadcrumb`），应通过同级 `WebPage` 承载 `breadcrumb` 与 `mainEntity`。
   - `Organization` 节点应补全 `name`、`alternateName`、`url`、`logo`、`description`、`contactPoint`、`areaServed` 等核心字段。

---

## 六、内链架构、多栏语义页脚与域名规范化

1. **零孤岛页（Zero Orphan Sitemap URLs）**：
   - 所有列入 `sitemap.xml` 的可索引 URL，必须在站内静态 HTML 中至少有 ≥ 1 条可达的 `<a href>` 内链（优先从首页/工具目录页与同分类环形滑动窗口互链覆盖），严禁出现“只放进 sitemap 但站内无任何静态链接”的孤岛页；
   - 若某页面（如独立联系页）已被弹窗替代而不再有站内入口，应及时移出 `sitemap.xml` 并标记 `noindex, follow`。
2. **语义化多栏页脚（Curated Mega Footer）**：
   - 全站 `<footer>` 推荐采用 **左侧 2 句品牌实体定位摘要 + 右侧 3–5 列精选核心导航（总计约 25–45 个高价值链接）**，集中向核心商业落地页与热门高频页传递内链权重，并让 AI 爬虫从任意子页抓取时立即识别全站产品矩阵；
   - **严禁堆砌全站数百个边缘链接**（稀释权重且拖慢 DOM 渲染）；
   - **页脚链接必须 100% 指向 `200 OK`、可索引且规范（Canonical）的公开 URL**，严禁链向 `noindex` 页（如登录、个人中心、支付页）或重定向别名路径；
   - 指向同一落地页内不同子选项/模型的快捷入口使用 `#hash` 锚点而非 `?query=` 参数，避免产生重复抓取 URL，同时前端可读取 `hash` 自动预选对应项；
   - **必须同步写入静态预渲染 HTML 的 `<footer>`**，不能只在客户端 JS 挂载后才渲染。
3. **禁止全站链接非规范（Non-Canonical）别名路径与重复域**：
   - 导航与面包屑不得大面积指向 canonical 指向他处的别名路径，避免浪费内链权重；
   - `www.` 及历史备用域名必须对普通页面返回 `301`/`308` 永久重定向至唯一主域名（不得返回 `200` 造成重复内容），同时保留根目录搜索引擎验证文件直出。

---

## 七、搜索引擎与 AI 爬虫可访问性（`robots.txt` + `sitemap.xml` + `llms.txt` / `llms-full.txt`）

1. **显式放行主流搜索引擎与 AI 爬虫**：
   - 公开站点的 `robots.txt` 必须允许 `/` 并显式放行：`Googlebot`、`Bingbot`、`Baiduspider`、`GPTBot`、`OAI-SearchBot`、`ChatGPT-User`、`PerplexityBot`、`ClaudeBot`、`Claude-SearchBot`、`anthropic-ai`、`Google-Extended`、`Applebot-Extended`、`Bytespider`、`Amazonbot`，仅禁止 `/api/` 及私有路径。
   - 必须提供 `Sitemap: https://<domain>/sitemap.xml`，以及面向 AI 检索的 `/llms.txt`（精简目录索引）和 `/llms-full.txt`（详版核心参数、定价与 FAQ 摘要）。
2. **私有页面防收录**：
   - 登录、注册、找回密码、个人中心、支付页、后台管理等私有页面必须通过响应头（`X-Robots-Tag: noindex, follow`）或 `<meta name="robots" content="noindex, follow">` 阻止收录。
3. **构建后自动化门禁**：
   - 配套自动化检查脚本，在每次生产构建后自动核验核心落地页的 `<title>` / `<meta description>` 长度、唯一 `<h1>`、诚实标题禁用词、语义对比表、FAQ 数量、JSON-LD 合法性以及 `sitemap.xml` / `llms.txt` 同步状态。

---

## 八、首屏加载速度与核心 Web 指标（PageSpeed ≥ 90）

1. **首屏 JS 严格按需懒加载**：
   - 首页/落地页入口包严禁同步打包非首页才用到的页面、重型工具组件、编辑器、图表库或第三方 SDK；仅在用户真正进入对应路由时再懒加载。
   - 静态预加载（`modulepreload`）仅预加载当前路由真正依赖的分包。
2. **防布局偏移与优先绘制（CLS / LCP）**：
   - 首屏 Logo 与关键展示图必须标注明确 `width`、`height` 并给核心 LCP 图加上 `fetchpriority="high"`；非首屏图片使用 `loading="lazy" decoding="async"`。
3. **压缩、缓存与低 TTFB（对齐 `PERF-BUDGET-001`）**：
   - **禁止在 HTML 响应头设置 `Cache-Control: no-transform`**：`no-transform` 会导致 Cloudflare 边缘跳过 Brotli/Gzip 压缩，使全站 HTML 以未压缩原文传输；
   - **禁止在所有公开 SSR 页每次请求同步穿透查远端数据库**：如全局布局读取功能开关，必须采用内存/边缘 `stale-while-revalidate` 缓存与短超时（≤ 1.5s），避免静态内容页 TTFB 飙升至 1 秒以上；
   - 所有大体积纯文本数据资产必须使用 Cloudflare 自动压缩的 MIME 类型（如 `.txt` / `.json` 触发 Brotli，避免未压缩 `.tsv`），配合 `Cache-Control: public, max-age=31536000, immutable`；
   - 禁止引入会拖慢国内访问的外部字体 CDN（如 `fonts.googleapis.com`）与未授权第三方脚本。
