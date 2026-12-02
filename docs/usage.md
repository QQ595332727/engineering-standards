# 日常使用

## 新项目

```text
$project-init 为当前项目初始化 Engineering Standards
```

或运行 `node <标准仓库>/scripts/es.mjs init --project .`。生成项目 AGENTS 受管理块、项目配置和精确版本锁。

## 存量或已上线项目

```text
$project-onboarding 接入当前项目并完成初步合规审计
```

Skill 先识别技术栈、业务能力、数据库/部署证据、Git 状态和既有规则；然后生成：

- `.engineering-standards/project-profile.json`
- `.engineering-standards/project-config.yaml`
- `.engineering-standards/standards-lock.yaml`
- `.engineering-standards/compliance-baseline.json`
- `.engineering-standards/reports/onboarding-audit.md`
- `.engineering-standards/migration-plan.md`

已有 `AGENTS.md` 只追加或更新带标记的受管理块，原文保持字节级不变。重复执行更新同一组文件，不产生副本。

## 开发、认证、安全与发布

```text
$feature-development 按当前项目锁定标准实现这个需求
$auth-development 审查并实现注册、登录或验证码变更
$security-audit 对当前变更进行只读安全审计
$release-check 执行发布前检查
$standards-evolution 把这次已验证的通用经验整理为提案
```

关键任务显式调用 Skill；自动匹配只是一种便利，不是保证。新增/修改功能执行项目已锁定版本，历史代码按迁移计划渐进整改。

## 项目升级和回滚

```powershell
node <标准仓库>/scripts/es.mjs upgrade --project . --dry-run
node <标准仓库>/scripts/es.mjs upgrade --project .
node <标准仓库>/scripts/es.mjs rollback --project . --list
node <标准仓库>/scripts/es.mjs rollback --project . --latest
```

升级前保存项目接入文件快照；未执行升级的项目锁保持不变。升级标准库不等于业务代码、数据库或部署已经升级。
