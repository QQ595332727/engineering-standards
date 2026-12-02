<!-- engineering-standards:begin -->
## Engineering Standards

任务开始时识别适用的项目锁与 Skill，只读取相关规则。已有合理 DEFAULT 直接采用，不反复询问；MUST 不得静默绕过，关键安全边界必须用代码或运行证据验证。项目未锁定时，新项目使用 `$project-init`，存量项目使用 `$project-onboarding`。完成后判断是否存在经过验证、可跨项目复用的经验；有价值时用 `$standards-evolution` 生成提案，不直接改全局规则。
<!-- engineering-standards:end -->
