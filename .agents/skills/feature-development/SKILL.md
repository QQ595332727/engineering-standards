---
name: feature-development
description: 在已接入 Engineering Standards 的项目中实现新功能、重构或缺陷修复，按项目锁定规则映射实现和测试；不用于建立项目接入基线。
---

# Feature Development

1. 阅读项目 AGENTS、`.engineering-standards/standards-lock.yaml`、项目配置、相关 Skill 以及 `~/.agents/rules/performance-by-default.md`。
2. 识别本次触达的能力和规则 ID；**写代码前必须完成 `PERF-BUDGET-001` 5 项资源预算核对**（匿名/首屏/切回/空闲请求数、热路径跨系统调用、写盘与日志放大、索引/包体/最小权限清理、体验与安全底线），不达标先改方案再编码；新/改代码执行锁定标准，未触达历史代码只登记迁移计划，除非用户批准扩大范围。
3. 优先复用项目现有实现和标准仓库已验证 package；DEFAULT 覆盖显式记录，SHOULD 偏离写理由，MUST 不得静默绕过。
4. 实现最小完整变更，测试正常、边界、失败、并发、权限语义及性能预算门禁（请求数/SQL 数/包体上限/最小权限清理）中适用部分。
5. 分别报告代码、测试、Git、数据库、部署和客户端证据，并判断是否值得用 `standards-evolution` 生成提案。
