# 部署

## DEPLOY-EVIDENCE-001 分层交付证据

分别记录本地测试、Git、数据库、构建、部署激活和真实客户端验收。未经授权不修改生产或推送远程。

## CF-STATIC-001 Cloudflare 静态资源与动态 Worker 分离

这是 Cloudflare profile 的 SHOULD，不适用于所有平台。公开静态资源可绕开动态 Worker；迁移必须保护原始验证文件路径、脚本 MIME、缓存一致性和私有资源权限。
