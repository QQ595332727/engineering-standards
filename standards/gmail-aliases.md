# INPUT-EMAIL-GMAIL-001 Gmail 别名规范化

- 等级：DEFAULT；作用域：跨项目通用；状态：active。
- 本轮只独立已有规则，`policies/authentication.yaml`与参考实现`packages/reference-js/src/email.mjs`均保持原样。

## 现有格式化保持不变

先按基础邮箱policy去除首尾空白，并统一账号匹配时的大小写。然后只针对**精确域名**`gmail.com`、`googlemail.com`：

1. 将域名统一为`gmail.com`。
2. 删除本地部分第一个`+`及其后全部内容。
3. 删除本地部分所有英文句点`.`。

例如，` A.B+news@googlemail.com `与`a.b+other@gmail.com`的规范匹配值都为`ab@gmail.com`。

其他域名保留本地部分的点和加号。例如`A.B+news@Example.COM`仍按既有基础policy得到`a.b+news@example.com`。不依据MX、Google托管、子域名或后缀相似性扩大范围；Google Workspace自定义域名也不执行个人Gmail的去点规则。[Google关于点和Workspace的说明](https://support.google.com/mail/answer/7436150)

个人Gmail支持加号后缀及点的地址变体；`gmail.com`与`googlemail.com`邮件送达同一地址。这些供应商事实支持当前策略，不能代替邮箱所有权验证。[Gmail官方别名说明](https://gmail.googleblog.com/2008/03/2-hidden-ways-to-get-more-from-your.html)、[Googlemail说明](https://support.google.com/mail/answer/10313)

## 与账号和历史数据的边界

规范值用于账号匹配、查重、数据库唯一性及相关限流；独立保留实际验证过的有效投递地址。不得仅因规范值相同就自动合并历史账号、转移资金/权限、改写登录邮箱或跳过验证。

本条规定格式化默认值；所有入口与数据库匹配一致性仍由`INPUT-EMAIL-001`的MUST约束。独立本条不自动修复现有业务中注册/登录/恢复的差异，也不自动升级项目锁或迁移账号。

参数唯一来源仍为`policies/authentication.yaml#/email`，不复制另一份可执行默认配置。DEFAULT偏离需项目记录理由；默认参数、算法及其启用状态在本次均不改变。

## 验证与采用

参考测试覆盖两个精确域名、多个点/后缀组合、幂等、非Gmail和Workspace边界、禁用折叠及无效输入。邮箱唯一索引、并发注册和旧账号冲突仍需项目侧按`INPUT-EMAIL-001`验证，纯函数测试不能证明数据库合规。

规则提取包含在标准库0.2.0；已锁定旧版本的项目需另行授权升级，不因这次文档/规则拆分自动改变业务。
