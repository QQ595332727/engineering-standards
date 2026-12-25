# 全站 SEO、GEO 与首屏性能规范（SEO-GEO-001）

完整可执行规范见 [`rules/seo-geo-web-vitals.md`](../rules/seo-geo-web-vitals.md)，机器可读策略见 [`policies/security.yaml#/seoGeo`](../policies/security.yaml)。

核心要求：
1. 公开页静态 HTML 直接在 `<div id="root">`（或 SSR 主 DOM）预渲染完整语义内容，严禁仅依赖 `<noscript>`；
2. 每页有且仅有 1 个语义明确的 `<h1>`，标题（中 22–34 字 / 英 ≤ 60 字符）与元描述（105–150 字符）长度合理且不被脚本意外覆盖；**有限免费试用的付费工具严禁在 `<title>` 与 `<h1>` 中宣称「免费工具」**，仅在元描述与正文如实说明试用额度；
3. 核心落地页（T1）以单一结构化 JSON 数据源统一驱动前端 Meta、静态预渲染 HTML、`llms.txt`/`llms-full.txt` 与构建后自动化验收脚本，对标搜索前排竞品配齐规格卡、对比表（`<table>`）、三步流程（`HowTo`）、适用场景与 ≥ 6 条真实 FAQ（`FAQPage`）；
4. 无真实评分数据时用 `@type: "Service"` 替代易报缺评分错误的 `SoftwareApplication`/`WebApplication`，绝不捏造虚假评分；
5. 零孤岛页、语义多栏页脚与域名规范化：`sitemap.xml` 中全部可索引 URL 均需有静态 HTML 内链可达；全站 `<footer>` 采用左侧品牌 2 句定位 + 右侧 3–5 列精选核心导航（约 25–45 个 200 OK 可索引规范链接，同页多入口用 `#hash` 防重复抓取）并同步写入静态预渲染 HTML；全站导航不链接 non-canonical 别名，`www.` 强制 301/308 跳转主域；
6. `robots.txt` 显式放行主流搜索与 AI 爬虫（含 `GPTBot`、`OAI-SearchBot`、`ClaudeBot`、`PerplexityBot` 等），同步提供 `sitemap.xml`、`llms.txt` 与 `llms-full.txt`；
7. 教程/文章页补齐 `Article` Schema 与 `datePublished`/`dateModified`，`TechArticle` 不直接挂载 `breadcrumb`；HTML 响应严禁 `Cache-Control: no-transform`（保障边缘 Brotli/Gzip 压缩），公开 SSR 页避免同步未缓存查库以压低 TTFB，首页按需懒加载重组件，目标 PageSpeed ≥ 90。
