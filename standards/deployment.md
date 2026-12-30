# 部署

## DEPLOY-EVIDENCE-001 分层交付证据

分别记录本地测试、Git、数据库、构建、部署激活和真实客户端验收。未经授权不修改生产或推送远程。

## DEPLOY-SMOKE-001 上线后真实浏览器可用性验收（MUST）

严禁仅凭 `HTTP 200` / `HEAD` 抽检判定站点上线成功。每次网站部署生效后，必须通过真实浏览器打开本次新增/改动页面及核心入口页，确认主内容正常渲染、无错误边界兜底页或白屏、控制台零未捕获 JS 报错且自有域名静态资源与接口无 `4xx/5xx`；发现异常须修复并复检通过后再交付。完整规范见 `rules/post-deploy-browser-smoke-check.md`。

## CF-STATIC-001 Cloudflare 静态资源与动态 Worker 分离

这是 Cloudflare profile 的 SHOULD，不适用于所有平台。公开静态资源可绕开动态 Worker；迁移必须保护原始验证文件路径、脚本 MIME、缓存一致性和私有资源权限。
