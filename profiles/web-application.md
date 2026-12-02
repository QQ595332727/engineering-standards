# Web Application Profile

适用于浏览器前端、HTTP API 和服务端/边缘运行时组成的 Web 应用。它将通用规则映射到常见实现，但不改变 MUST 的安全目标。

## 能力映射

| 发现信号 | 能力 | 优先规则 |
|---|---|---|
| `package.json` + React/Vue/Svelte/Next 等依赖 | frontend、web | TEST-BOUNDARY-001、DEPLOY-EVIDENCE-001 |
| API 路由、OpenAPI、Worker fetch handler | api、public-endpoint | AUTHZ-SERVER-001、RATE-LIMIT-001、ERR-PROBLEM-001 |
| Supabase 配置或 migrations | database、supabase | DB-MIGRATION-001、DB-RLS-001 |
| 登录/OTP/会话代码 | authentication、otp、session | INPUT-EMAIL-001、INPUT-EMAIL-GMAIL-001、AUTH-*、RATE-LIMIT-001 |
| 上传路由、R2/Storage SDK | file-upload | SEC-UPLOAD-001 |
| wrangler 配置 | cloudflare-workers、deployment | CF-STATIC-001、DEPLOY-EVIDENCE-001 |

## 验证边界

移动与桌面宽度、匿名/登录/管理员、跨账号、加载/空/错误状态分别验证。前端隐藏和路由守卫不替代 API/RLS；浏览器验证不替代服务端上传检查；构建、push、数据库迁移、Worker 激活和正式域名行为分别记录。
