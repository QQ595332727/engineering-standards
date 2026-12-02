# 更新、维护与回滚

## 发布流程

1. 从短分支修改规则、policy、Skill 或工具。
2. 更新测试、`CHANGELOG.md`、`VERSION` 和迁移说明。
3. 运行 `npm test`、`npm run check`、`npm run e2e`、`git diff --check`。
4. 审核安全/兼容性影响后合并；正式版本创建 `vX.Y.Z` 标签，不重写标签。
5. 项目通过 `upgrade --dry-run` 查看差异，授权后分别升级并验证。

## 回滚

- 用户级安装：`sync` 前自动备份旧 Skill；`uninstall` 不删除被用户修改的文件。
- 项目接入：`upgrade` 前在 `.engineering-standards/backups/` 保存锁、配置、基线和报告；`rollback --latest` 恢复最近快照。
- Git：优先用新提交回退，不重写已发布历史。已知安全修复不得在无风险评估时降级。
- 数据库/生产：本 CLI 不执行生产迁移或回滚；必须使用项目自己的可恢复流程并单独授权。

## 持续演进

完成缺陷修复或审计后，先判断经验是否跨项目、是否已有同类规则、证据是否充分。只有满足条件时使用 `standards-evolution` 生成 `evolution/proposals/` 提案；提案经去重、测试和审核后才进入全局规则。Skill 不是后台程序，不会在无人运行时自行更新。
