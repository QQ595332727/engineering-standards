# 安装、多工具自动同步与卸载

## 前置条件

- Node.js 20+；Git 用于版本控制与自动拉取远端更新。
- 支持 Antigravity、Codex、Claude Code、Cursor、Windsurf、GitHub Copilot 等主流 AI 编程工具。

## 基础安装

```powershell
node scripts/es.mjs doctor
node scripts/es.mjs check
node scripts/es.mjs install --dry-run
node scripts/es.mjs install
```

默认写入：

- `~/.agents/skills/<skill-name>`：本仓库的七个用户级 Skills。
- `~/.agents/rules/<rule-name>.md`：跨工具共享规则正文（如 `performance-by-default.md`）。
- `~/.engineering-standards/install-manifest.json`：来源路径、版本、提交和受管理文件哈希。
- `~/.engineering-standards/backups/`：升级前备份。

已有非本体系管理的同名 Skill 会被拒绝，不会覆盖。全局 `AGENTS.md` 必须单独审查并显式执行：

```powershell
node scripts/es.mjs install --global-agents --dry-run
node scripts/es.mjs install --global-agents
```

若现有全局文件不是本工具管理的，命令会拒绝覆盖并退出；如需在保留原有个人规则的前提下追加受管理块，可先将受管理区块放入 `<!-- engineering-standards:begin -->` 与 `<!-- engineering-standards:end -->` 之间，或使用 `auto-sync --append-managed`。

## 跨工具与多项目自动同步（`auto-sync`）

在 `~/.engineering-standards/sync-config.json` 中配置本机工具入口与工作区目录（此文件仅保存在本机用户目录，不提交到开源仓库）：

```json
{
  "schemaVersion": 1,
  "branch": "main",
  "toolFiles": [
    "~/.codex/AGENTS.md",
    "~/.gemini/config/GEMINI.md",
    "~/.claude/CLAUDE.md"
  ],
  "workspaceFiles": [
    "C:/Workspace/AGENTS.md"
  ],
  "workspaceRoots": [
    "C:/Workspace"
  ],
  "upgradeProjects": false
}
```

执行完整同步：

```powershell
# 预览将同步哪些工具与项目
node scripts/es.mjs auto-sync --pull --dry-run

# 实际执行：拉取 origin/main -> 运行 es check -> 同步 Skills/Rules/各工具受管理块/各项目 AGENTS 受管理块
node scripts/es.mjs auto-sync --pull
```

安全保护机制：
1. `--pull` 仅在仓库工作区干净时执行 `git fetch` + `git pull --ff-only`，若本地有未提交改动会跳过拉取并记录日志，绝不覆盖本地工作。
2. 同步前强制执行 `validateRepository()`（等同 `es check`），标准库校验失败立即中止，绝不把损坏规则扩散到本机。
3. 对 `GEMINI.md`、`CLAUDE.md`、`AGENTS.md` 等多工具入口，仅替换 `<!-- engineering-standards:begin --> ... <!-- engineering-standards:end -->` 受管理区块，区块外的个人规则（如本机环境变量或专属项目规范）字节级保留。
4. 每次运行自动记录摘要到 `~/.engineering-standards/sync.log`（自动截断保留近期记录）。

### Windows 定时自动同步

```powershell
# 注册开机登录 + 每 30 分钟静默同步任务
powershell -ExecutionPolicy Bypass -File scripts/setup-auto-sync.ps1 -WorkspaceRoot "C:\Workspace"

# 如需卸载定时任务
powershell -ExecutionPolicy Bypass -File scripts/setup-auto-sync.ps1 -Uninstall
```

## 同步与卸载

```powershell
node scripts/es.mjs sync --dry-run
node scripts/es.mjs sync
node scripts/es.mjs uninstall --dry-run
node scripts/es.mjs uninstall
```

卸载只删除安装清单中登记且哈希仍匹配的文件。用户修改过的文件会保留并报告。仓库本身和项目接入文件不会随用户级卸载删除。
