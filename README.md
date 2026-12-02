# Engineering Standards

面向 Codex 开发网站、APP、SaaS、API 和后台服务的独立工程标准仓库。它把长期指令、任务工作流、规范正文、默认参数、项目锁定、自动检查与经验演进分层管理，避免把全部规则塞进一个 `AGENTS.md` 或 Skill。

当前版本：`0.2.0`。运行时只依赖 Node.js 20+，政策文件采用 YAML 1.2 兼容的 JSON 子集，因此无需安装第三方解析器。

## 快速开始

```powershell
node scripts/es.mjs doctor
node scripts/es.mjs check
node scripts/es.mjs install --dry-run
```

`install` 默认安装用户级 Skills 到 `~/.agents/skills`，但不会修改已有全局 `AGENTS.md`。如需安装全局入口，先审查差异，再显式运行 `node scripts/es.mjs install --global-agents`；遇到非本体系管理的同名文件会拒绝覆盖。

在任意存量项目中，最简单的 Codex 指令是：

```text
$project-onboarding 接入当前项目并完成初步合规审计
```

也可直接运行：

```powershell
node <engineering-standards路径>/scripts/es.mjs onboard --project .
```

该流程只生成/更新受管理的接入文件与审计报告，不修改业务代码、数据库或生产配置。详细说明见 [安装](docs/installation.md)、[使用](docs/usage.md)、[架构](docs/architecture.md) 和 [维护与回滚](docs/maintenance.md)。

## 目录职责

- `standards/`：技术中立的规范正文与稳定规则 ID。
- `policies/`：机器可读默认参数和约束的唯一配置来源。
- `profiles/`：技术栈映射，不改变通用安全目标。
- `packages/`：经过测试的确定性参考实现。
- `.agents/skills/`：按任务加载的工作流。
- `scripts/es.mjs`：幂等安装、接入、校验、升级与回滚工具。
- `tests/`：结构、实现和端到端回归。
- `evolution/`：提案、决策与有期限例外。

## 安全边界

初次接入以只读发现和基线为先。未经批准，不执行大规模重构、破坏性数据库迁移、认证替换、历史数据修改、生产配置修改、远程推送或发布。CI 能验证仓库内容，但未配置远程分支保护时不能独立阻止错误合并。
