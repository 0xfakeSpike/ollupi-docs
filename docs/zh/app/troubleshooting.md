# 常见问题

## 刚才的任务没动静

| 看到什么 | 先做什么 |
|---|---|
| 发送后断线，原内容还在 | 等连接恢复，再看会话末尾是否已有那条消息。重复点发送可能创建另一轮 |
| 已分派，待办没有结果 | 打开对应项目会话，处理审批或回答问题，再核对最后一次工具结果 |
| 找不到刚改过的文件 | 比对服务器、身份、项目和环境。仓库的不同检出不共享未提交修改 |
| 模型提示输入过大 | 先减小本轮附件和消息。新开会话只能减少旧历史，无法缩小新文件 |
| 工具中断，结果未知 | 先核对文件、提交或外部系统的记录。确认操作没生效再重试 |


先判断当前用的是 Desktop 管理的「这台 Mac」，还是手工添加的远端服务器。前者包含本机 Mac Sandbox 与 Ollupi 两个进程；后者的 Ollupi 和 Sandbox 都由远端部署负责。

## 「在这台 Mac 上开始」失败

本机顺序是 runner `59191` → 带 token `/health` → Ollupi `59188`。任一步失败都不会得到可用连接。

| 现象或日志 | 原因 | 处理 |
| --- | --- | --- |
| 端口已被占用 | 另一个进程监听 `59191` 或 `59188` | 先确认是否已启动另一份 Ollupi，再退出重复的实例 |
| `local sandbox refused its health check` | runner 没启动好，或 token/HTTP 响应不对 | 先看 `local-server.log` 中 runner 的 stderr；不要只测 Ollupi `/healthz` |
| `Choose a dedicated sandbox directory...` | 基目录包含用户 home、Ollupi `data`，或与它互相包含 | 在 **设置 → 环境 → Sandbox 服务配置** 选独立目录，不能选 `~` 或 `~/.ollupi/data` |
| `deployment.sqlite must be a private file with mode 600` | 部署库不是普通私有文件 | 停止服务，确认它是普通文件并执行 `chmod 600 ~/.ollupi/data/deployment.sqlite` |
| `configure an external sandbox` | Ollupi 没加载到 Mac 或 Cloudflare provider | 检查 `OLLUPI_MAC_SANDBOX_*`、`sandbox_endpoints` 和 `--default-sandbox` |

Desktop 管理的 Ollupi 异常退出会有限次重试，runner 退出也会带停 Ollupi。反复失败时不要不停点重试，先读日志的第一处错误。

## 日志在哪

本机 Ollupi 的 stdout/stderr 与 Mac runner 的 stderr 写在 Electron logs 目录的 `local-server.log`，macOS 通常是：

```text
~/Library/Logs/Ollupi/local-server.log
```

远端服务器的日志不在这台 Mac；去远端的 launchd、Docker 或服务管理器查看。Desktop 的连接错误页只说明握手/HTTP 诊断结果，不包含远端完整日志。

## 远端一直重连或被拒绝

| 提示 | 含义 | 检查 |
| --- | --- | --- |
| Cloudflare Access `403` | Access 没接受 Service Token | Client ID/Secret；策略 Action 必须是 Service Auth |
| 网关 `401` | Ollupi 不接受 token 或 profile | `<secret>.<profile>`；profile 必须已存在；普通与 operator secret 不要混 |
| `403 host not allowed` | 反向代理保留了公网 Host | cloudflared 设置 `originRequest.httpHostHeader: 127.0.0.1`，或 Ollupi 加 `--allow-host` |
| WebSocket 1006 后持续重试 | 网络、TLS、Origin 或服务不可达 | 先用带相同 Access 头的 `/healthz` 区分边缘与 Ollupi；Desktop Origin 要由 `--allow-origin ollupi` 放行 |

`/healthz` 200 只证明网关存活。还要在 **设置 → 环境** 看到 provider 并创建环境，才能证明外部 Sandbox 可用。

## 协议版本不一致

如果窗口提示协议不匹配，先确认选中的是预期服务器。更新桌面应用。若使用独立部署，联系服务维护者核对引擎与应用版本。恢复连接后，先检查原会话再决定是否重发。

## 添加工作区或检出失败

只有连接 Desktop 管理的本机服务才能添加本地文件夹，直接使用原目录。GitHub 项目接受 SSH 或 HTTPS 地址，首次在某环境使用时才准备检出。

- 私有仓库：把 SSH key/凭据配置在 Mac runner 的 macOS 账户或对应云环境里。
- provider 不可用：环境仍可能留在列表里，但无法 resolve；先恢复 endpoint。
- 基目录改过：已有 checkout 留在旧位置，新 checkout 用新位置；改设置不会自动搬文件。
- runner 必须启用 `manageWorkspaces`，Ollupi 的 Mac endpoint 必须是 workspace 模式。

## 终端或命令被 Sandbox 拦下

黄色的「沙箱：…」是 provider 返回的拒绝，不是 Renderer 自己判断。Desktop 管理的 runner：

- 普通 agent 命令默认不能联网，只能在允许的工作区范围写；
- `~/.ollupi/data` 在 `denyRead` 中，即使请求 full access 也不应读取；
- 交互式终端由 runner 的 `allowTerminal` 决定；
- host 文件与完全访问由 `allowHostAccess` 决定。

远端 runner/Cloudflare 的能力由远端配置决定，不能拿本机行为推断。不要为了绕过拒绝把 Ollupi 数据目录放进 Sandbox 根目录。

## 模型不见了或不能编辑

- 模型目录在当前服务器的 `data/deployment.sqlite`。切换服务器后看到的是另一套目录。
- 普通网关 token 只能选择已有模型；要增删提供方需要 operator token。
- beta.40 首次打开旧数据会把旧 store 的模型目录迁到部署库。迁移失败先备份，再检查文件权限和日志。
- 新部署的目录本来就是空的，需要运营者添加提供方。

模型保存后新的一轮立即使用；正在调用的那一轮继续用原客户端。

## MCP 显示「未连接」

「用到时启动」不是故障。真正失败时卡片会显示原因；修正命令、URL 或密钥并保存即可。本地进程型 MCP 在身份的第一个环境中启动，provider 缺少进程或 stdin/stdout 能力时也会失败。

## 从头开始或恢复备份

不要只删一个 SQLite 文件：`store.sqlite`、`deployment.sqlite` 与附件承担不同数据。

1. 退出 Desktop 或停止独立 Ollupi。
2. 把整个 `~/.ollupi` 改名为带日期的备份。
3. 重新打开并点 **在这台 Mac 上开始**。

这只重置本机 Ollupi 部署，不会清掉 `~/Library/Application Support/Ollupi/settings.sqlite` 的服务器列表或浏览器登录态。恢复时同样先停服务，再把整套目录换回；不要让新旧版本同时写一份数据库。
