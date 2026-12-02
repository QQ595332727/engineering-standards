# Node + Cloudflare + Supabase Profile

适用于 Node 工具链、Cloudflare Workers/Pages/R2 和 Supabase Auth/Postgres 的组合。现有不同架构无需为了套用此 profile 强行迁移。

- Cloudflare 可信客户端地址只在受控源站边界读取平台注入头；不能信任正文或任意代理头。
- 公开静态资源优先 Static Assets/Pages/R2，自定义动态 Worker 处理 API、SSR 和鉴权。
- Supabase 新表按 Data API 暴露面启用 RLS 和最小 grant；service role 只在服务端管理流程使用。
- SQL migration 先应用并验证 schema/RLS/RPC 权限，再部署依赖代码；本地生成类型或构建不能证明远端已迁移。
- Worker、数据库、浏览器/设备的可观测证据分层报告。
