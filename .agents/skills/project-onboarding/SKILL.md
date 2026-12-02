---
name: project-onboarding
description: 将正在开发或已上线的存量项目接入 Engineering Standards，识别技术栈和部署证据、保留既有规则、建立只读合规基线并生成锁定、报告、迁移和例外记录；也用于后续检查、渐进整改、升级与回滚。新空项目使用 project-init。
---

# Project Onboarding

开始前完整读取目标项目适用的 `AGENTS.md`、Git 状态和本 Skill。需要分类细则或输出说明时读 [工作流参考](references/workflow.md)。

## 默认接入

1. 从当前目录向上确认项目根和已有指令；读取文档、配置、测试、迁移、Git 历史与决策。只收集文件名/规则和脱敏证据，不打印 secret。
2. 将本 Skill 所在目录记为 `<Skill目录>`，不要到目标项目中寻找脚本。先运行 `node "<Skill目录>/scripts/onboard.mjs" --project <项目根> --dry-run`。若项目根不明确、工作树有会重叠的未提交改动或发现破坏性要求，停下说明；否则运行不带 `--dry-run` 的同一命令。
3. 审查生成的 profile、规则适用矩阵、证据基线、迁移计划和版本锁。已有 AGENTS 只更新标记块，原有正文不得覆盖；重复运行不得产生副本。
4. 初次接入不改业务代码、数据库、历史数据、认证体系、生产配置或远程仓库。将部署配置标为“配置证据”，除非实际只读核实过线上状态。
5. 报告严重安全风险、高风险、一般规范、优化建议和历史兼容性问题；给出代码位置、搜索范围、证据与未判断项。

## 后续模式

- `检查/审计`：只读运行 `node "<Skill目录>/scripts/onboard.mjs" --project . --audit-only`，不更新项目文件。
- `整改`：先基于迁移计划建立独立 `standards/onboarding-*` 分支；只修用户批准的批次并运行相关测试。
- `升级`：先运行标准仓库 CLI 的 `upgrade --project . --dry-run`，授权后升级锁和基线；未升级项目保持旧锁。
- `回滚`：使用 `rollback --project . --latest` 恢复接入文件快照，再验证项目；不要自动回滚生产数据或安全修复。
- `经验沉淀`：成熟经验交给 `standards-evolution` 生成 draft 提案，不直接修改全局 active 规则。

输出必须列出标准版本/提交、Git 状态、生成或未改动的文件、规则分类、测试结果、生产边界和下一步需要授权的事项。
