# ADR-0001 分层标准与严格 JSON 子集政策

- 状态：accepted
- 日期：2026-12-02

## 决策

AGENTS 保持短小；Skill 只组织工作流；规范正文与机器索引分离；policies 使用 JSON 语法的 YAML 1.2 子集；CLI 使用 Node 标准库。

## 依据

该方案在 Windows、Linux 和 CI 上无需额外依赖即可严格解析、校验和复制，避免多个文档维护相同默认值。代价是 policies 不使用缩进式 YAML；若未来引入成熟解析依赖，需要在次版本中迁移并保留兼容读取。
