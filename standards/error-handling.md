# 异常处理

## ERR-PROBLEM-001 稳定且不泄密的错误响应

默认采用 RFC 9457 Problem Details 或等价结构。机器错误码稳定，用户文案可本地化；请求 ID 关联内部日志，生产响应不泄露堆栈、SQL、secret 或账号存在性。
