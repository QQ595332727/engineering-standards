# 全站 SEO、GEO 与首屏性能规范（SEO-GEO-001）

完整可执行规范见 [`rules/seo-geo-web-vitals.md`](../rules/seo-geo-web-vitals.md)，机器可读策略见 [`policies/security.yaml#/seoGeo`](../policies/security.yaml)。

核心要求：
1. 公开页静态 HTML 直接在 `<div id="root">`（或 SSR 主 DOM）预渲染完整语义内容，严禁仅依赖 `<noscript>`；
2. 每页有且仅有 1 个语义明确的 `<h1>`，标题与元描述长度合理且不被脚本意外覆盖；
3. 无真实评分数据时用 `@type: "Service"` 替代易报缺评分错误的 `SoftwareApplication`/`WebApplication`，绝不捏造虚假评分；
4. `robots.txt` 显式放行主流搜索与 AI 爬虫（含 `GPTBot`、`OAI-SearchBot`、`ClaudeBot`、`PerplexityBot` 等），同步提供 `sitemap.xml` 与 `llms.txt`；
5. 首页首屏严格按需懒加载非首页重组件，显式标注首屏图尺寸与 `fetchpriority="high"`，目标 PageSpeed ≥ 90。
