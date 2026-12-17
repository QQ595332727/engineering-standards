# Engineering Standards

面向多 AI 编程工具（Antigravity、Codex、Claude Code、Cursor、Windsurf、GitHub Copilot 等）的独立通用软件工程标准仓库，适用于网站、APP、SaaS、API 和后台服务。它将长期指令、任务工作流（Skills）、规范正文、机器可读默认参数、性能预算红线、项目锁定、自动校验与跨工具自动同步分层管理，避免把全部规则塞进单个文件，同时确保多工具、多项目始终共享同一套最新标准。

- 开源仓库：[https://github.com/QQ595332727/engineering-standards](https://github.com/QQ595332727/engineering-standards)
- 当前版本：`0.4.0`
- 许可证：[MIT](LICENSE)
- 运行依赖：仅需 Node.js 20+（零第三方运行时依赖，政策文件采用 YAML 1.2 兼容 JSON 子集）

## 快速开始

```powershell
git clone https://github.com/QQ595332727/engineering-standards.git
cd engineering-standards
node scripts/es.mjs doctor
node scripts/es.mjs check
node scripts/es.mjs install --dry-run
node scripts/es.mjs install
```

### 多工具一键接入与自动同步维护

当任意工具或协作方在 GitHub 上补充了新规则、Skill 或性能红线后，本机可通过 `auto-sync` 自动拉取并安全同步到所有 AI 工具与项目：

```powershell
# 手动执行一次完整拉取与跨工具同步（不破坏受管理标记外的个人规则）
node scripts/es.mjs auto-sync --pull

# 在 Windows 上注册定时自动同步（开机登录 + 每 30 分钟静默同步，仅在工作区干净且通过 check 时生效）
powershell -ExecutionPolicy Bypass -File scripts/setup-auto-sync.ps1 -WorkspaceRoot "C:\YourWorkspace"
```

详细同步配置（如 `~/.engineering-standards/sync-config.json`）与多工具接入方式见 [安装与自动同步](docs/installation.md) 和 [维护与回滚](docs/maintenance.md)。

### 在存量项目或新项目中接入

在任意存量项目中，可直接对 AI 工具下达：

```text
$project-onboarding 接入当前项目并完成初步合规审计
```

或运行 CLI：

```powershell
node <engineering-standards路径>/scripts/es.mjs onboard --project .
```

该流程只生成/更新受管理的接入文件与审计报告，不修改业务代码、数据库或生产配置。详细说明见 [安装](docs/installation.md)、[使用](docs/usage.md)、[架构](docs/architecture.md) 和 [维护与回滚](docs/maintenance.md)。

## 目录职责

- `standards/`：技术中立的规范正文与稳定规则 ID（含 `PERF-BUDGET-001` 等 20 条核心规则）。
- `rules/`：跨工具同步到 `~/.agents/rules/` 的完整共享红线文档（如 `performance-by-default.md`）。
- `policies/`：机器可读默认参数和约束的唯一配置来源。
- `profiles/`：技术栈映射（Web、Node/Cloudflare/Supabase、Python、Flutter/Android 等），不改变通用安全与性能底线。
- `packages/`：经过测试的确定性参考实现。
- `.agents/skills/`：按任务加载的工作流（7 个核心 Skill）。
- `scripts/es.mjs`：幂等安装、多工具同步、接入、校验、升级、回滚与自动拉取维护工具。
- `scripts/setup-auto-sync.ps1`：Windows 定时自动同步任务注册脚本。
- `tests/`：规则结构、参考实现、多工具同步与端到端回归测试。
- `evolution/`：提案、决策与有期限例外。

## 安全与体验底线

- 初次接入以只读发现和基线为先，未经批准不修改业务代码、数据库、历史数据、认证体系或生产配置。
- 自动同步仅更新 `<!-- engineering-standards:begin -->` 与 `<!-- engineering-standards:end -->` 之间的受管理块，**绝不覆盖或破坏受管理块之外的个人/项目专属规则**。
- 无论云服务使用免费版还是付费版，高性能与最小资源开销均为默认首要目标，同时绝不以牺牲正常用户体验与任何安全边界为代价。
