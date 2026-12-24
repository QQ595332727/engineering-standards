# 全站 SEO、GEO（LLM 可读性）与首屏性能默认规范（SEO-GEO-001）

> **跨项目单一事实来源（Single Source of Truth）**：本规范适用于所有面向公网的 Web 站点与落地页（包括但不限于图片大王、包装大王、泡泡换装、斑马个人收款通及后续所有新站），默认作为所有网站与所有公开页面的开发与验收基线。目标是在**保持用户可见页面极度简洁**的前提下，确保搜索引擎、AI 检索爬虫（LLM）和 PageSpeed 均达到高质量标准。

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

## 三、标题（`<title>`）与元描述（`<meta name="description">`）规范

1. **长度与关键词前置**：
   - **标题 `<title>`**：中文站建议 **22–34 个汉字**（英文 45–60 字符），把最核心的品牌/功能搜索词放在最前面，避免过短浪费点击率或过长被搜索结果截断。
   - **元描述 `<meta name="description">`**：中文站建议 **70–130 个汉字**（英文 110–160 字符），简明说明核心价值、运行方式与隐私保障。
2. **禁止脚本意外覆盖**：
   - 构建脚本合并路由元数据时，严禁用子目录/工具清单的短文案覆盖首页的完整 `<title>` 与 `<meta name="description">`。
3. **如实表述**：
   - 离线/纯本地工具强调「在线xxx、网页xxx、纯本地运行、文件不上传、隐私性100%」；
   - 付费产品/服务绝不虚假宣称「免费」。

---

## 四、结构化数据（JSON-LD）合规与零造假

1. **严禁捏造虚假评分或评论**：
   - 绝不得为了应付工具提示而编造 `aggregateRating` 或 `review`（会触发搜索引擎垃圾内容处罚）。
2. **消除 `SoftwareApplication` 缺评分报错**：
   - 在站点没有真实可核验的用户评分/评论数据时，**禁止输出带 `offers` 却无 `aggregateRating`/`review` 的 `@type: "SoftwareApplication"` 或 `@type: "WebApplication"` 节点**。
   - 统一改用合规且富含语义的 `@type: "Service"`（搭配 `provider`、`serviceType`、`areaServed`、`availableChannel`、`hasOfferCatalog`），配合 `Organization`、`WebSite`、`ItemList`、`HowTo`、`FAQPage`、`BreadcrumbList`，既能让 Google 与 LLM 准确理解业务与计费，又实现 JSON-LD 零报错、零造假。

---

## 五、搜索引擎与 AI 爬虫可访问性（`robots.txt` + `sitemap.xml` + `llms.txt`）

1. **显式放行主流搜索引擎与 AI 爬虫**：
   - 公开站点的 `robots.txt` 必须允许 `/` 并显式放行：`Googlebot`、`Bingbot`、`Baiduspider`、`GPTBot`、`OAI-SearchBot`、`ChatGPT-User`、`PerplexityBot`、`ClaudeBot`、`Claude-SearchBot`、`anthropic-ai`、`Google-Extended`、`Applebot-Extended`、`Bytespider`、`Amazonbot`，仅禁止 `/api/` 及私有路径。
   - 必须提供 `Sitemap: https://<domain>/sitemap.xml` 与面向 AI 检索的 `/llms.txt`。
2. **私有页面防收录**：
   - 登录、注册、找回密码、个人中心、支付页、后台管理等私有页面必须通过响应头（`X-Robots-Tag: noindex, follow`）或 `<meta name="robots" content="noindex, follow">` 阻止收录。

---

## 六、首屏加载速度与核心 Web 指标（PageSpeed ≥ 90）

1. **首屏 JS 严格按需懒加载**：
   - 首页/落地页入口包严禁同步打包非首页才用到的页面、重型工具组件、编辑器、图表库或第三方 SDK；仅在用户真正进入对应路由时再懒加载。
   - 静态预加载（`modulepreload`）仅预加载当前路由真正依赖的分包。
2. **防布局偏移与优先绘制（CLS / LCP）**：
   - 首屏 Logo 与关键展示图必须标注明确 `width`、`height` 并给核心 LCP 图加上 `fetchpriority="high"`；非首屏图片使用 `loading="lazy" decoding="async"`。
3. **压缩与缓存（对齐 `PERF-BUDGET-001`）**：
   - 所有大体积纯文本数据资产必须使用 Cloudflare 自动压缩的 MIME 类型（如 `.txt` / `.json` 触发 Brotli，避免未压缩 `.tsv`），配合 `Cache-Control: public, max-age=31536000, immutable`；
   - 禁止引入会拖慢国内访问的外部字体 CDN（如 `fonts.googleapis.com`）与未授权第三方脚本。
