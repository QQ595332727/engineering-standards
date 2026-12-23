# Cloudflare Turnstile 页面底部预执行与超时回退规范（AUTH-HUMAN-001）

> **跨项目单一事实来源（Single Source of Truth）**：本规范由斑马个人收款通线上实测沉淀而来，适用于采用 Cloudflare Turnstile（含 Supabase Auth 原生集成与自建认证服务端 `siteverify`）的 Web 站点与混合/原生 APP，目标是在**不弱化任何服务端安全边界与零增加公开页开销**的前提下，消除“点提交后干等验证码”的卡顿体验并大幅降低弱网误切/误报率。

---

## 一、核心机制与放宽等待超时（MUST / DEFAULT）

1. **脚本与配置加载超时放宽**：
   - Turnstile 脚本加载（`https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`）超时放宽至 **`30s`**（替代过短的 15s，避免国内/弱网环境首次加载误判失败）。
   - 认证配置请求（如 `/api/account/config`、`/v1/auth/config`）与前端票据核验请求（如 `/api/turnstile/verify`）超时统一放宽至 **`20s`**。
2. **整体挑战超时与自动重试**：
   - 整体验证等待超时放宽至 **`45s`**（有图片验证码自动回退路径时）或 **`60s`**（无图片回退/独立 Turnstile 模式时）。
   - 脚本加载完成及触发 `before-interactive-callback` / `after-interactive-callback` 时，自动顺延等待截止时间至 **`60s`**，避免用户正在点击交互验证时被提前掐断。
   - 必须开启自动重试：`retry: "auto"`、`'retry-interval': 4000`、`language: "zh-cn"`、`'response-field': false`，并按容器宽度自适应尺寸（`< 300px` 使用 `'compact'`，其余使用 `'flexible'`）。
3. **预执行过期保护与后台零死刷**：
   - 预执行模式启用 `'refresh-expired': "auto"` 与 `'refresh-timeout': "auto"`。
   - 收到 `expired-callback` 时，**立即清空前端旧 Token 并重新锁定关键提交按钮**，绝不携带过期 Token 提交。
   - **后台页签不死刷**：若过期发生在后台页签（`document.visibilityState === "hidden"`），仅标记 `expiredWhileHidden = true` 并暂停超时计时器，不循环刷请求；待用户切回前台（`visibilitychange -> visible`）时再自动执行 `reset()` 并恢复计时。

---

## 二、Web 受保护表单页面底部预执行（DEFAULT）

1. **适用页面**：
   - 登录页（含密码登录、验证码登录、后台管理员登录 `/admin/login`）、注册页（`/register`）、找回密码页（`/forgot-password`）、后台修改密码页，以及需要人机验证的在线反馈/高风险提交表单。
2. **表单立即可输入 + 底部静默预执行**：
   - 进入受保护表单页后，邮箱/手机号/密码/验证码输入框**立即可输入**，绝不因人机验证未就绪而禁用输入框或弹出遮罩打断输入。
   - 同时在表单**底部**立即挂载并执行 Turnstile（`execution: "render"`），用户填写表单的几秒内即并行完成验证。
3. **关键提交按钮门禁与消费后原地重置**：
   - 依赖人机验证的关键提交按钮（`登录`、`获取验证码` / `发送验证码`、`重新发送验证码`、`提交反馈` 等）在未拿到有效 Token 前保持禁用（或明确提示“等待安全验证完成”），拿到 Token 后**立即解锁**，点击即可携预取 Token 秒发请求，不再二次等待。
   - **消费或失败即重置**：Token 一旦发出（无论服务端返回成功或失败），前端必须立即清空本地 Token 状态，并在原地静默调用 `reset()` 开启下一轮预执行（避免二次提交复用一次性 Token）。
4. **失败 / 超时 / 旧内核回退**：
   - **自建认证后端（支持服务端图片验证码回退，如斑马）**：Turnstile 失败、超时、缺少 siteKey 或旧版 Chromium（`< 90`）时自动切换内嵌图片验证码；内嵌图片验证码**严禁抢占邮箱/密码输入框焦点**（`autoFocus={!inline}`），用户输入满 6 位数字后自动解锁提交按钮。
   - **Supabase 原生 Turnstile 认证站点（如图片大王、泡泡换装、包装大王）**：失败、超时（`timeout-callback`）或浏览器不支持（`unsupported-callback`）时展示清晰中文提示并提供一键「重试安全验证」按钮，同时保留已填写的表单内容不丢失。

---

## 三、Android / 混合 APP 原生内嵌预执行（DEFAULT）

1. **零第三方依赖原生 PlatformView**：
   - 在原生登录页与修改密码页底部直接内嵌轻量化原生 WebView `PlatformView`（复用本地打包的 `account-shell/` 资产，通过 `ResizeObserver` 回传真实高度自适应容器）。
   - **懒挂载省资源**：仅在账户页激活时挂载，停留在业务首页/收款页时绝不挂载、0 后台请求。
   - **一致的按钮解锁与原地重置**：验证通过即回调解锁原生「登录」/「发送验证码」按钮，点击直接携带预取 Token 提交，不再弹窗干等；消费或提交失败后原地静默重置。

---

## 四、资源预算与安全底线（MUST，绝不妥协）

1. **公开页 0 加载（对齐 `PERF-BUDGET-001`）**：
   - 公开首页、工具落地页、SEO 静态页**严禁加载** `challenges.cloudflare.com/turnstile` 脚本，也严禁在全局布局提前注入 Turnstile。仅在真正挂载受保护表单或触发频控挑战时按需加载。
2. **服务端校验零弱化（对齐 `AUTH-VERIFY-001`）**：
   - 预执行仅优化前端等待时机，**绝不改变任何服务端安全边界**：服务端（或 Supabase Auth）必须继续严格校验 `siteverify`、一次性 Token 防重放、`action` 绑定、主体级失败计数与多维限流。
   - 传输失败以外的服务端拒绝（4xx/验证失败）**严禁自动重放同一个一次性 Token**。
