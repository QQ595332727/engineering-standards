# Cloudflare 边缘防护、防 WAF 绕过与防刷账单最高规范（CF-WORKER-001 · MUST）

> **强制级别**：`MUST`（适用于所有使用 Cloudflare Workers / Pages / WAF / CDN 以及按量计费上游 API 的生产站点）。
> **联动规则**：与 `PERF-BUDGET-001`、`CF-STATIC-001`、`ABUSE-QUOTA-001`、`SEO-GEO-001`、`INTL-GLOBAL-001` 协同执行。

---

## 1. 封堵 Worker 后门与临时入口（防绕过自定义域名 WAF）

1. **显式写入 Wrangler 配置**：所有生产 Cloudflare Worker（API、队列消费者、Cron、重定向 Worker）必须在 `wrangler.jsonc` / `wrangler.toml` 中显式声明：
   ```jsonc
   "workers_dev": false,
   "preview_urls": false
   ```
   禁止仅在 Cloudflare 控制台手工关闭，否则下次 `wrangler deploy` 会自动复活公开入口。
2. **前端与认证白名单零后门残留**：
   - 前端代码严禁保留 `*.workers.dev` 兜底请求地址；
   - 服务端 Turnstile `siteverify` 的 `hostname` 白名单与 CORS `Origin` 白名单仅放行当前站点的正式生产自定义域名（本地开发地址仅限开发/测试边界），严禁残留 `*.pages.dev`、`*.workers.dev` 或其他站点/废弃域名。
3. **临时测试 Worker 用完即删**：任何临时压测或验证 Worker 在验证结束后必须立即 `wrangler delete` 删除，禁止遗留孤立入口。
4. **源站隔离**：若存在自建源站（VPS/ECS），防火墙仅放行 Cloudflare 回源 IP 段，禁止源站公网 IP 裸奔直连。

---

## 2. Cloudflare WAF 大小写铁律与蜜罐零误杀拦截

1. **`lower(...)` 强制规范**：Cloudflare WAF 的 `contains` 运算符**区分大小写**。凡涉及 User-Agent 或 URI 路径的子串匹配规则，一律强制写成 `lower(http.user_agent)` 与 `lower(http.request.uri.path)`，严禁裸写 `contains`。
2. **高危扫描蜜罐边缘秒封**：非 WordPress / PHP 站点在 Cloudflare WAF Custom Rules 边缘层直接 `Block` 常见踩点路径（不进入 Worker、不消耗 Worker 调用量）：
   - `/.env`、`/.git`、`/wp-login.php`、`/wp-admin`、`/xmlrpc.php`、`/phpmyadmin` 等。

---

## 3. 爬虫分级治理（区分 AI 搜索引用 vs 吸血训练/竞品爬虫）

1. **必须放行（真实搜索流量与 AI 搜索引用）**：
   - 传统主流搜索爬虫：`Googlebot`、`Bingbot`、`Applebot`、`DuckDuckBot`（中文/国内业务必须放行 `Baiduspider`）；
   - AI 搜索与实时引用爬虫：`OAI-SearchBot`、`ChatGPT-User`、`Claude-SearchBot`、`Claude-User`、`PerplexityBot`、`Perplexity-User`。
2. **动态 SSR Worker 站点精准拦截高消耗零转化爬虫**：
   - 通过 `lower(http.user_agent)` 在 WAF 边缘层拦截几乎不带来转化却高并发扫站的爬虫（如 `meta-externalagent`、`meta-webindexer`、`ccbot`、`semrushbot`、`mj12bot`、`dotbot`、`blexbot`、`dataforseobot` 等）；
   - 若需拦截无头浏览器（`headlesschrome`），**必须附带 `and not cf.client.bot`**，防止误伤 Google 渲染引擎与官方已验证爬虫；
   - 若站点自身需定期运行第三方 SEO 审计（如 Ahrefs Site Audit），切勿永久封锁对应审计爬虫。
3. **静态站禁止挂全局 `_middleware` 返回 410 Gone**：
   - 静态 Pages 站点严禁为了旧链接返回 `410` 而挂载全局 `_middleware` 白烧 Pages Function 额度，直接由静态层返回 `404`。

---

## 4. CDN 缓存穿透防护（精准忽略无意义 Query String）

1. **防 `?v=随机数` 穿透打爆源站/SSR Worker**：在 Cloudflare Cache Rules 中，对公开静态资源（图片、JS、CSS、字体等）与纯无参数展示页配置忽略无关 Query String。
2. **禁止全站一刀切**：Cache Rules **必须显式排除**所有带业务语义的查询参数与动态路由（`/api/*`、`/login`、`/register`、`/profile`、`/payment`、`/admin`、推广参数 `?ref=`、标签切换 `?tab=`、回调 `?code=` 等），避免破坏登录跳转、返佣追踪与接口响应。

---

## 5. 上游付费 API 财务级硬封顶与熔断（绝不依赖告警邮件）

1. **预算告警不等于防线**：云厂商或第三方 API 的 Budget Alert 仅发通知、不自动停机。
2. **预付费硬封顶 + 服务端硬熔断**：所有按量产生真实费用的上游 AI / 短信 / 存储接口，优先采用**预付费余额硬封顶（禁止绑定无上限自动透支信用卡）**，并叠加服务端 `ABUSE-QUOTA-001` 免费池日总额硬上限与分钟滚动限速；极端攻击下宁可触发 402/429/503 熔断，绝不产生失控天价账单。
