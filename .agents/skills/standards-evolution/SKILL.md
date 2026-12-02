---
name: standards-evolution
description: 将缺陷修复、审计或维护中经过验证且跨项目适用的经验整理为 Engineering Standards 更新提案；不直接把单项目业务规则写入全局标准。
---

# Standards Evolution

1. 确认证据来自已验证行为，说明风险/收益、适用边界和复现方式；临时绕行、产品文案、金额、域名、客户数据和密钥不进入提案。
2. 搜索规则、policies、packages 和现有提案，合并重复项并标出冲突、项目例外和来源时效。
3. 使用 `templates/proposal.md` 在 `evolution/proposals/` 创建结构化提案，包含迁移、兼容性、安全/隐私、测试、替代方案和待确认事项。
4. 默认只生成 draft，不修改 active 规则。安全强制、默认行为、权限和兼容性变化必须明确审核后才合并和发版。
5. 若提案获批准，更新规则、policy、测试、CHANGELOG、VERSION 和迁移说明；运行完整检查并保留 Git 审查记录。
