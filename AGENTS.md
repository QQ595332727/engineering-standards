# Engineering Standards 仓库指令

本仓库是跨项目工程标准的唯一事实来源。修改前先运行 `node scripts/es.mjs doctor`，再读取与任务相关的 `standards/`、`policies/` 和 Skill；不要把项目专属金额、文案、域名、供应商密钥或业务模型写成全局规则。

规则变化必须保持稳定 ID，更新 `standards/rules.json`、对应规范正文、测试、`CHANGELOG.md` 和 `VERSION`。不得静默弱化 MUST；DEFAULT 可被项目配置显式覆盖；SHOULD 偏离必须记录理由。

提交前至少运行：

```powershell
npm test
npm run check
npm run e2e
git diff --check
```

安装或接入脚本不得覆盖非本体系管理的文件。全局 AGENTS、已有 Skill、生产配置、远程仓库和破坏性迁移都需要明确授权。验证时分别报告本地、Git、数据库、部署和真实客户端证据；模拟结果不得冒充线上验证。
