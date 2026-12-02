# 安装与卸载

## 前置条件

- Node.js 20+；Git 仅在需要提交、锁定提交或建立迁移分支时必需。
- 本地 Codex 可使用仓库级 `AGENTS.md` 和 `.agents/skills/`。当前官方资料同时存在 `~/.agents/skills` 与旧示例 `~/.codex/skills`；本仓库采用前者作为默认，并保留显式 `--skills-dir` 兼容入口。

## 安装

```powershell
node scripts/es.mjs doctor
node scripts/es.mjs install --dry-run
node scripts/es.mjs install
```

默认写入：

- `~/.agents/skills/<skill-name>`：本仓库的七个用户级 Skills。
- `~/.engineering-standards/install-manifest.json`：来源路径、版本、提交和受管理文件哈希。
- `~/.engineering-standards/backups/`：升级前备份。

已有非本体系管理的同名 Skill 会被拒绝，不会覆盖。全局 `AGENTS.md` 必须单独审查并显式执行：

```powershell
node scripts/es.mjs install --global-agents --dry-run
node scripts/es.mjs install --global-agents
```

若现有全局文件不是本工具管理的，命令只给出建议合并内容并退出；请人工合并或先备份后明确处理。

## 同步与卸载

```powershell
node scripts/es.mjs sync --dry-run
node scripts/es.mjs sync
node scripts/es.mjs uninstall --dry-run
node scripts/es.mjs uninstall
```

卸载只删除安装清单中登记且哈希仍匹配的文件。用户修改过的文件会保留并报告。仓库本身和项目接入文件不会随用户级卸载删除。
