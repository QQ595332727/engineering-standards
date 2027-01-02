# 全局国际化与多语言 SEO / GEO 最高规范（INTL-GLOBAL-001 · MUST）

> **强制级别**：`MUST`（最高红线规范，适用于所有面向公开用户的多语言 Web 站点与后续全部新功能开发、功能维护和页面改版）。
> **联动规则**：与 `PERF-BUDGET-001`（性能预算）、`SEO-GEO-001`（SEO/GEO 与首屏速度）、`UI-CONSISTENCY-001`（统一 UI 交互）及 `DEPLOY-EVIDENCE-001`（发布验收）协同执行。

---

## 1. URL 架构与语言路由红线

1. **每语种独立可抓取 URL**：每个受支持语种必须拥有独立、规范、全小写的路径前缀（如 `/zh-tw/`、`/en/`、`/ja/`、`/ko/`、`/de/`、`/fr/`、`/es/`、`/pt-br/`、`/it/`）；已有存量站点为保护既有搜索排名与外链，可将默认主语种保留在根路径 `/`，并将默认语种显式前缀（如 `/zh-cn/...`）及大小写/尾斜杠变体规范化重定向至唯一规范 URL。
2. **禁止按 IP 或浏览器语言强制跳转**：严禁对搜索引擎爬虫或首次访问用户按 IP 或 `Accept-Language` 做强制重定向，以免破坏抓取索引与跨区访问；仅允许提供**可关闭的非侵入式语言推荐条**。
3. **跨语种路由无损一致**：站内所有公开导航链接、工具入口、面包屑、分页与落地页 CTA 必须经由统一 `localizePath(path, locale)` 函数生成当前语种路径，确保用户在任意非默认语种下浏览时不意外跳回默认语种。
4. **认证与支付回调隔离**：第三方 OAuth 与支付回调优先复用固定白名单回调入口并通过受控站内 `redirect` 参数带回当前语种路径，避免因多语种前缀破坏回调白名单或产生开放重定向风险。

---

## 2. 文案与代码严格解耦（新功能与维护强制要求）

1. **全界面零遗漏翻译（含表单占位符与动态节点）**：今后任意新功能开发、组件改造、缺陷修复或跨项目复用，所有面向用户的可见文本均必须纳入多语言翻译覆盖，严禁仅翻译页面主体却遗漏局部组件：
   - 必须覆盖：导航、标题、按钮、标签、弹窗提示、空状态、报错信息、底部图文说明、工具目录/分类、**所有 `<input>` / `<textarea>` / `[contenteditable]` 的 `placeholder` / `data-placeholder` 预留文字**、`title`、`aria-label`、`alt`、`document.title`、`<meta name="description">`，以及同源内嵌 `<iframe>` 工具栏与菜单；
   - 必须排除（绝不误译）：`<script>` / `<style>` / `<code>` / `<pre>` 代码内容、用户已输入的表单/富文本正文、语言切换器中的各语种母语自称（`data-language-switcher`）、以及中文语种专属词典查询结果（如中文押韵词库/成语本身，标注 `data-no-i18n`）。
   - 必须在同一提交内同步补全全部已上线语种，严禁先只写单语种留待以后补译。
2. **可复用多级运行期翻译架构与领域术语保护**：
   - 面向包含海量工具页或动态文案的站点，优先采用「核心框架词典（`messages.ts` + 按语种懒加载）+ 全量 UI 词典包（`public/i18n/ui-<prefix>.json`）+ 可逆 `WeakMap` DOM 翻译器（`DomTranslator`）」架构：默认主语种 **0 额外请求、0 运行期开销**，切换非默认语种时自动按「精确匹配 → 索引化参数模板（`{0}`/`{1}`）→ 复合分隔段回退」三级匹配并支持 `WeakMap` 无损切回默认语种；
   - 批量生成多语言词典时必须引入**领域 SaaS 术语表保护**（品牌名、核心业务词如抠图/去水印/白底图/无损放大/积分/打包下载/继续处理等使用地道母语行业表达，严禁机械直译），并在生成后执行 CJK 残留自动化审计，确保除法定备案号与明确排除项外无中文泄漏。
3. **地道本地化而非机械直译**：导航、SEO 标题、元描述、H1、CTA 与落地页文案必须符合目标语言母语表达与本地搜索意图，禁止同一语种内多个页面复用相同 `<title>` 或机械照搬默认语种文案。
4. **默认按需懒加载（对齐 `PERF-BUDGET-001`）**：默认语种以外的语言包与多语言大体积内容数据必须采用按需动态导入（Lazy Chunk）或按需静态 JSON 请求，严禁将全部语种词典同步打包进默认首页首屏包，确保匿名公开页 0 额外业务 API 请求与极速首屏加载。
5. **安全回退机制**：运行期语言包合并必须具备深层回退（缺失字段自动回退至基准语种而不崩溃、不出现原始 key 字符串暴露给用户），同时由构建前自动化校验脚本阻断任何缺失字段合入主干。

---

## 3. 多语言技术 SEO 与 GEO（AI 搜索与大模型引用）双国际化红线

1. **每页唯一语言标记与自指 Canonical**：每个可索引公开页面（含静态预渲染 HTML 与 SPA 路由切换后）必须准确设置：
   - `<html lang="<BCP-47>">`（如 `zh-CN`、`zh-TW`、`en`、`ja`、`ko`、`de`、`fr`、`es`、`pt-BR`、`it`）；
   - 自指 `<link rel="canonical" href="...">`（绝对 URL，指向当前语种规范地址，绝不将非默认语种 Canonical 指回默认语种）。
2. **完整双向 `hreflang` 与 `x-default`**：每个多语言可索引页面必须输出全量受支持语种的 `<link rel="alternate" hreflang="..." href="..."/>` 以及指向全球兜底英语版（或项目约定兜底语种）的 `hreflang="x-default"`，且所有语种间严格双向互指、与 Canonical 一一对应。
3. **Open Graph 与本地化结构化数据**：同步输出当前语种 `og:locale` 与其余语种 `og:locale:alternate`；JSON-LD（`WebPage`、`Service`、`HowTo`、`BreadcrumbList`、`FAQPage` 等）的 `inLanguage`、名称、描述、步骤与问答正文须与当前语种一致，且延续 `SEO-GEO-001` 严禁捏造虚假评分。
4. **静态预渲染覆盖**：高价值入口页、核心工具页与多语言 SEO 落地页必须在构建阶段为全部受支持语种输出独立静态 HTML（语义内容与唯一 `<h1>` 直接位于 `<div id="root">` 内，而非仅放 `<noscript>`），确保不执行 JavaScript 的搜索引擎与 AI 爬虫均可直接抓取本地化内容与内链。
5. **分语种 GEO 知识索引（`llms.txt` & `llms-full.txt` 全语种覆盖）**：
   - 每个非默认语种必须独立生成本地化 `/<prefix>/llms.txt`（结论先行摘要、核心免费额度/计费事实、全部工具与核心专题页索引）与 `/<prefix>/llms-full.txt`（完整多语种结构化说明、操作步骤与高密度 Q&A 问答，方便 ChatGPT、Perplexity、Claude、Gemini、Google AI Overviews 等直接引用）；
   - 根路径 `/llms.txt` 与 `/llms-full.txt` 必须提供全语种 GEO 目录索引，串联所有分语种 `llms.txt` / `llms-full.txt` 入口；
   - 每个语种 HTML `<head>` 必须声明 `<link rel="alternate" type="text/plain" title="LLMs Guide (<nativeName>)" href=".../<prefix>/llms.txt" />`，并在 `robots.txt` 中对全部语种前缀显式放行主流搜索与 AI 检索爬虫（`Googlebot`、`Bingbot`、`GPTBot`、`OAI-SearchBot`、`ChatGPT-User`、`PerplexityBot`、`ClaudeBot`、`Claude-SearchBot`、`Google-Extended` 等）。
6. **Sitemap Index 与分语种 Sitemap**：站点地图必须采用 `<sitemapindex>`（`/sitemap.xml`）按语种拆分为 `/sitemap-<locale>.xml`，每条多语言 URL 携带 `xmlns:xhtml` 完整双向 `<xhtml:link rel="alternate" hreflang="..."/>`；私密、认证、管理后台与重复别名路由必须从全部 Sitemap 中彻底剔除，并在 `robots.txt` 中同时屏蔽根路径与 `/*/` 语种前缀路径。
7. **诚实 SEO / GEO 数据原则**：严禁捏造或虚标任何关键词搜索量、竞争度、排名或 Google/AI 收录承诺；SEO 关键词矩阵必须标注搜索意图并明确声明需通过 Google Search Console / 实际数据验证。

---

## 4. 语言切换器与用户体验规范

1. **显著且无障碍的语言切换入口**：页头（桌面与移动端均可见）提供带键盘导航、Escape 关闭与 `aria-expanded` / `aria-label` 的语言切换器，展示各语种母语自称（Native Name）。
2. **路径无损切换**：用户切换语种时必须保留当前业务路径、查询参数与锚点（如 `/en/pricing?ref=a` → `/ja/pricing?ref=a`），绝不强行重置回首页；并记住用户主动选择的语种偏好。
3. **多语言布局弹性防溢出**：德语、法语、西班牙语、葡萄牙语、俄语等文案通常比中文长 40%–80%，按钮、页头导航、标签与卡片必须具备合理换行、截断或自适应间距，禁止在任意受支持语种下出现重叠、裁切或横向滚动条。

---

## 5. 发布前自动化门禁与上线后实测（MUST）

1. **自动化巡检脚本必过**：任何涉及页面、路由、文案、SEO 或构建脚本的提交，构建后必须运行自动化 i18n 检查脚本（如 `npm run check:i18n`），强制校验：
   - 全部语种字典 0 缺失/空值键；
   - 同一语种内 SEO `<title>` 0 重复；
   - 构建产物 HTML 的 `<html lang>`、自指 Canonical、双向 `hreflang`（含 `x-default`）、本地化 `llms.txt` `<link rel="alternate" type="text/plain">` 与 `<h1>` 100% 完整一致；
   - 全部分语种 `/<prefix>/llms.txt` 与 `/<prefix>/llms-full.txt` 存在且内容完整，根 `/llms.txt` 正确索引全部语种；
   - `sitemap.xml` 索引与各分语种 Sitemap 合法且 0 私密路由泄漏；
   - `robots.txt` 规则完整且指向主 Sitemap Index。
2. **上线后真实浏览器多语种抽检**：每次生产发布生效后，必须在真实浏览器中打开默认语种及至少 3 个代表性非默认语种页面（含首页、工具页与 SEO 落地页），核验语言切换保路径、`hreflang`/Canonical DOM 状态、0 控制台运行时错误与 0 自有域名 4xx/5xx。
