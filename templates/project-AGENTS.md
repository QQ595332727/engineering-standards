<!-- engineering-standards:begin -->
## Engineering Standards（受管理）

本项目锁定位于 `.engineering-standards/standards-lock.yaml`。新增或修改功能必须读取锁定版本的适用规则、项目配置和相关 Skill；历史代码按 `.engineering-standards/migration-plan.md` 渐进整改。MUST 不得覆盖，DEFAULT 覆盖写入项目配置，SHOULD 偏离记录理由。未经批准不得大规模重构、破坏性迁移、替换认证、修改历史数据或生产配置。

**开发前强制红线（PERF-BUDGET-001 · MUST）**：无论云服务免费版还是付费版，均将高性能与最小资源开销作为默认方案，同时不牺牲正常用户体验与任何安全边界；动手改代码前必须按 `~/.agents/rules/performance-by-default.md` 完成 5 项资源预算核对，并为关键链路配套自动化预算门禁测试。
<!-- engineering-standards:end -->
