# 官方资料核实记录

核实日期：2026-12-02（Asia/Shanghai）。

| 主题 | 结论 | 来源 | 状态 |
|---|---|---|---|
| AGENTS 发现 | Codex 从用户全局位置及仓库根到当前目录逐层读取，越靠近当前目录越具体；支持 `AGENTS.override.md` | https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide | 已核实公开页面 |
| Skill 结构 | `SKILL.md` 需要 name/description front matter，可附 references/scripts/assets；描述用于匹配，正文按需加载 | https://developers.openai.com/plugins/build/skills | 已核实公开页面 |
| 项目级 Skill | 当前项目可使用 `.agents/skills/` | https://developers.openai.com/api/reference/cli | 已核实公开页面 |
| 用户级 Skill | 当前安装参考列出 `~/.agents/skills/`；较早官方博客示例也出现 `~/.codex/skills/` | https://developers.openai.com/api/reference/cli 和 https://developers.openai.com/blog/eval-skills | 存在官方路径演进；本仓库默认新路径并提供兼容参数 |
| 显式调用 | 可用 `$skill-name` 显式要求 Skill，模型也可按描述自动选择 | https://developers.openai.com/api/docs/guides/tools-skills | 已核实公开页面；自动选择不保证每次发生 |
| 沙箱/云端 | 代理只能访问执行环境提供的文件、凭据和网络；云端/自托管环境需显式准备能力与路径 | https://developers.openai.com/api/docs/guides/agents-api/environments/security | 已核实公开页面 |
| 低熵认证值限流 | 少于 64 bit 的认证秘密必须由验证方限制连续失败次数；生成新秘密不得重置失败计数，100 次是上限而非推荐默认值，可采用更严格阈值 | https://pages.nist.gov/800-63-4/sp800-63b.html | 2026-12-05 已核实公开页面 |
| TOTP 在线猜测与重放 | TOTP 的最佳攻击是暴力猜测；验证端不得重复接受已成功使用的值，并应限制可接受时间步窗口 | https://www.rfc-editor.org/rfc/rfc6238 | 2026-12-05 已核实 RFC |
| CAPTCHA 服务端验证 | CAPTCHA/token 必须在服务端校验，并结合速率限制与配额；CAPTCHA 本身不是不可绕过的独立防线 | https://cheatsheetseries.owasp.org/cheatsheets/Bot_Management_and_Anti-Automation_Cheat_Sheet.html | 2026-12-05 已核实公开页面 |

官方 Codex 手册抓取器尝试访问 `https://developers.openai.com/codex/codex-manual.md` 时返回 HTTP 403，因此改用上述官方页面的窄范围搜索和页面内容核实。桌面客户端包版本无法通过本机 Appx 模块读取；已确认 Codex CLI 版本为 0.153.4。实际桌面自动发现新用户 Skill 需在安装后新开 Codex 会话验证，本仓库不把结构测试冒充客户端触发测试。
