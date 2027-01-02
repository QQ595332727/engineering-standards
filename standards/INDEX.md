# 规则索引

机器可读主索引为 [`rules.json`](rules.json)。每个规则在主索引中包含稳定 ID、版本、状态、作用域、触发条件、等级、规范、理由、参数引用、例外、实现映射、验收标准、测试、来源、核实日期和变更记录；本页按领域导航，不复制默认参数。

| 领域 | 规则 |
|---|---|
| 输入 | INPUT-EMAIL-001、[INPUT-EMAIL-GMAIL-001](gmail-aliases.md) |
| 认证与验证码 | AUTH-PASSWORD-001、[AUTH-SESSION-001](authentication.md)、AUTH-OTP-001、AUTH-VERIFY-001、[AUTH-HUMAN-001](authentication.md)、[AUTH-ADMIN-MFA-001](authentication.md) |
| 权限 | AUTHZ-SERVER-001 |
| 限流与防刷 | [RATE-LIMIT-001](rate-limiting.md)、[ABUSE-QUOTA-001](rate-limiting.md) |
| 安全 | SEC-SECRET-001、SEC-UPLOAD-001 |
| 数据库 | DB-MIGRATION-001、DB-RLS-001 |
| API | API-IDEMPOTENCY-001、API-ASYNC-001 |
| 异常 | ERR-PROBLEM-001 |
| 日志 | LOG-REDACT-001 |
| 测试 | TEST-BOUNDARY-001 |
| 性能与资源预算 | [PERF-BUDGET-001](performance.md) |
| SEO / GEO 与首屏速度 | [SEO-GEO-001](seo-geo.md) |
| 全局国际化与多语言 SEO / GEO | [INTL-GLOBAL-001](i18n.md) |
| Web UI 与交互规范 | [UI-CONSISTENCY-001](ui-ux.md) |
| 支付与充值 | [PAY-OPCPAY-001](payment.md) |
| 部署 | DEPLOY-EVIDENCE-001、CF-STATIC-001、CF-WORKER-001 |

规则等级只有 MUST、DEFAULT、SHOULD；PROJECT 是作用域而非强度。项目可覆盖 DEFAULT，偏离 SHOULD 要记录理由，MUST 只能通过有期限、经批准并含补偿控制的例外流程处理。
