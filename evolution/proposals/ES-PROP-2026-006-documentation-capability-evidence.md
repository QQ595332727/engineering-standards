# ES-PROP-2026-006 文档规划词与已实现能力分离

- status: draft
- source: 仅有两个 README 和许可证的规划仓库；隔离目录复现
- relatedRules: [AUTHZ-SERVER-001, RATE-LIMIT-001, SEC-SECRET-001, LOG-REDACT-001, TEST-BOUNDARY-001]
- owner: 待指定
- supplements: ES-PROP-2026-002-evidence-scanning.md；不覆盖该已有草案

## 问题与根因

Engineering Standards 0.3.0 / 698b625ec90bef676645932528c6139df1221229 的 scripts/es.mjs:173-200 将所有已读文件内容拼为 corpus，然后用 auth、workflow 等词推断已实现能力。README 描述未来身份认证或工作流即可触发 authentication、authorization、async-job，后续无证据分类又可能被呈现为应用安全 finding。规划文字不是实现证据。

现有 002 草案讨论证据采集和缺证据分级；本补充只讨论能力来源及文档/实现区分，不复制其 Glob 或数据库建议。

## 复现证据与适用范围

在独立临时目录仅放英文/中文 README 和 Apache-2.0 许可证。README 明确 Planning stage，内容描述计划中的 authentication、authorization 和 audit workflow；不含路由、程序、配置、包清单、数据库或可执行测试。通过 onboard.mjs --project <临时目录> 实际运行接入，退出码 0。生成 profile.capabilities 为 always、async-job、authentication、authorization；初始摘要含 9 个 finding、1 个 manual-review、9 个 not-applicable。已在第二个隔离目录复现同样能力误判，未修改 active 标准。

适用于规划仓库、文档仓库及含示例/迁移说明的项目。不能由“只在文档看到”直接推断真实大型应用不存在某能力。

## 建议变更与替代方案

为能力记录来源类别、文件位置、证据强度和状态，区分 planned、candidate、implemented 和 unknown。文档/注释提示可指导调查，但须有可复查实现或运行证据才能作为 implemented。候选能力相关规则保持未知或人工复核，不能仅凭无证据确认为漏洞。

具备完整范围和文件清单的纯文档项目可人工确认运行能力不适用；一般项目扫描未覆盖时仍是 unknown。always 规则保持适用，不因文档阶段移除 MUST。人工复核及原始自动结果分层保存，重复接入不能无提示覆盖人工结论。

简单忽略所有 Markdown 或让项目删除技术词会丢失有用线索，均不作为默认方案。

## 安全、隐私与兼容性影响

不新增已验证安全结论、不弱化 MUST、不将缺少实现线索自动判通过。只保存类别、位置和脱敏依据，不复制私有源码或真实凭据。旧版 capabilities 字符串列表可保留兼容视图，同时新增来源/状态；迁移时保留旧自动候选和人工记录。

## 迁移、测试与回滚

审批后在独立变更实现：纯文档正反例、真实认证路由、带示例的真实应用、注释/测试夹具、未知和未覆盖模块、always 规则、已有人工复核及幂等接入。验证真实实现不会漏识别，文档计划不会变成已实现。发布新版本后由项目显式升级，不静默改锁。回滚仅恢复扫描器、适用性数据和锁，不回滚产品安全修复。

## 来源与待确认事项

证据来自两个仅含文档的隔离快照、真实接入输出及 scripts/es.mjs:173-200。待确认能力状态的 Schema、候选能力对规则选择的行为、人工复核保留机制及与 002 的合并方案。此提案仅 draft；未修改标准规则、policy、CLI、VERSION、CHANGELOG 或已有提案。
