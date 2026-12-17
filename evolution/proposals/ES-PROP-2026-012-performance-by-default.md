# ES-PROP-2026-012 高性能默认架构与开发前资源预算门禁（PERF-BUDGET-001）

- status: approved
- source: 生产全链路性能与资源消耗审计（Cloudflare Workers/DO/R2/Static Assets + Supabase Postgres + Web/Mobile 客户端）
- relatedRules: ["CF-STATIC-001", "DB-MIGRATION-001", "TEST-BOUNDARY-001", "LOG-REDACT-001"]
- owner: 仓库维护者

## 问题与根因

开发新功能时默认只验证“功能正确”，缺少开发前的资源预算约束和自动化性能门禁，导致在多个真实项目中反复出现同类高消耗模式：
1. 公开页对匿名访客无条件发起用户信息与客服会话请求，动态 Worker 重复渲染纯静态 SEO 页面；
2. 高频接口（如账户查询、列表页）嵌套 DO RPC、绕过缓存的 R2 读取（`{ fresh: true }`）或循环 `head` 查询；
3. 滚动会话续期每 5 分钟及每次无交互挂载即执行 `UPDATE sessions`，或每个普通请求同步写数据库审计表，造成写放大与大量日志摄入；
4. 前端组件各自建 WebSocket、10s 过密心跳、挂载与 `ready`/`focus` 无防重连发；
5. Worker 包体内联大量图片与未引用死图，鉴权图片 `no-store` 每次重复查库；
6. 定时清理将多表 `DELETE` 放进同一事务，其中部分表无 `DELETE` 权限导致整批每晚静默回滚；去重/聚合查询依赖运行期 `TEXT::jsonb` 解析。

## 复现证据与适用范围

* 适用于所有 Web、边缘计算（Cloudflare Workers/Pages/DO/R2）、数据库（Supabase/PostgreSQL/D1）及移动端项目，无论免费版还是付费版云服务均适用。
* 实测优化后：Worker 上传包体 gzip 缩小约 89.6%，静态资产目录缩小约 79.5%，公开 SEO 页静态直出 0 Worker 调用，核心汇总 SQL 提速 11 倍，Cron 清理恢复零回滚。

## 建议变更与替代方案

* 新增通用 `MUST` 规则 `PERF-BUDGET-001`（`standards/performance.md`、`standards/rules.json`、`policies/security.yaml#/performance`）。
* 在 `profiles/node-cloudflare-supabase.md`、`templates/global-AGENTS.md`、`templates/project-AGENTS.md`、`feature-development` 与 `release-check` Skill 中嵌入开发前 5 项资源预算门禁。
* 各项目配套自动化预算门禁测试（包体上限、请求/SQL 计数、最小权限 Cron 实测）。

## 安全、隐私与兼容性影响

* 明确划定不可退让底线：所有性能优化均不得削弱服务端鉴权、租户隔离、私有资源保护、限流防刷，也不得破坏防闪屏、即时到账通知、断线恢复与旧客户端兼容。

## 迁移、测试与回滚

* 新增代码必须立即执行 `PERF-BUDGET-001`；存量项目按审计优先级渐进整改。
* 通过 `engineering-standards` 仓库的 `npm run check && npm test` 与各项目性能门禁测试验证。

## 来源与待确认事项

* 已由用户明确指示作为跨工具、每次开发前的强制首要原则直接生效。
