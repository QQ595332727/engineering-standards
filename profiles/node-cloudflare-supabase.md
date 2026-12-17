# Node + Cloudflare + Supabase Profile

适用于 Node 工具链、Cloudflare Workers/Pages/R2 和 Supabase Auth/Postgres 的组合。现有不同架构无需为了套用此 profile 强行迁移。

- Cloudflare 可信客户端地址只在受控源站边界读取平台注入头；不能信任正文或任意代理头。
- 公开静态资源与无个人态 SEO 页优先 Static Assets/Pages/R2，自定义动态 Worker 处理 API、SSR 和鉴权；严禁将大图或死资源内联进 Worker 包体。
- 高频接口（鉴权/账户/列表）遵循 PERF-BUDGET-001：主库连接惰性初始化，禁止热路径跨 DO/R2 `{ fresh: true }` 扇出、循环 `head()` 与逐请求同步写审计表；鉴权私有媒体存私有 R2 并启用 `private` 缓存与 `ETag/304`。
- Supabase 新表按 Data API 暴露面启用 RLS 和最小 grant；高频过滤/聚合避免运行期 `TEXT::jsonb` 全扫；定时清理函数在最小权限角色下实测零回滚；service role 只在服务端管理流程使用。
- SQL migration 先应用并验证 schema/RLS/RPC 权限，再部署依赖代码；本地生成类型或构建不能证明远端已迁移。
- Worker、数据库、浏览器/设备的可观测证据分层报告。
