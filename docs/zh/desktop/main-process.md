# 主进程

Electron 主进程负责应用生命周期和只能在本机完成的能力。Renderer 开启 `sandbox` 与 `contextIsolation`、关闭 `nodeIntegration`，只能调用 preload 暴露的 `DesktopApi`，没有通用 Node 或 shell 权限。

## 启动与退出

`apps/desktop/src/main/index.ts` 只装配模块：

1. 注册 `app://ollupi` scheme，取得单实例锁。
2. 打开 Electron `userData/settings.sqlite`，读取服务器列表和这台 Mac 的稳定 device id。
3. 解析 `OLLUPI_HOME`（默认 `~/.ollupi`），创建 `LocalServer`、活动目标 `Backend`、浏览器、更新器和 presence 采样器。
4. `app.whenReady` 后提供 Renderer，注册 IPC，解析活动服务器，创建窗口并连接。
5. 退出前先结束 presence、写完浏览器历史、停止 Desktop 管理的本机服务，再安装已下载更新。

macOS 上关闭窗口只是隐藏，进程与会话继续运行；⌘Q 才走退出链路。

## 活动服务器

`ServerStore` 在 `userData/settings.sqlite` 的 `settings` 表保存服务器列表、活动 id、网关 token 与可选的 Cloudflare Access Client ID/Secret。凭据是明文，界面只显示“已保存”，编辑时留空沿用旧值。

`Backend` 不托管远端进程，它只把当前目标转换成 `ready {url, token, profile}`。WebSocket 握手失败通常只有 1006，所以主进程用相同凭据对根路径发普通 HTTP 请求，把 Cloudflare 403、网关 401、Host 403 等拒绝转成可诊断状态。

## 本机 Ollupi 与 Mac Sandbox

`LocalServer` 管理两个独立子进程：

- runner：`Resources/bin/ollupi-sandbox-macos`，默认 `127.0.0.1:59191`；
- runtime：`Resources/bin/ollupi serve`，默认 `127.0.0.1:59188`。

启动时先写一份临时 runner 配置，默认基目录 `<OLLUPI_HOME>/users`，开启托管工作区、终端和 host access，并拒绝读取 `<OLLUPI_HOME>/data`。runner 的 bearer token 健康检查通过后才启动 Ollupi。Ollupi 收到：

- `OLLUPI_GATEWAY_TOKEN` / `OLLUPI_OPERATOR_TOKEN`；
- `OLLUPI_MAC_SANDBOX_URL` / `TOKEN` / `MODE=workspace`；
- `OLLUPI_MAC_SANDBOX_ROOT_PATH`；
- `OLLUPI_MAC_SANDBOX_EPHEMERAL=1`，避免本次回环连接覆盖独立部署保存的 `mac` endpoint。

任一进程异常退出会带停另一边；Ollupi 意外退出最多自动重试三次。切换外部服务器、移除本机条目或退出应用会发送 SIGTERM，五秒后仍不退出才 SIGKILL。

## 两类 SQLite

| 文件 | 主进程是否直接写 | 内容 |
| --- | --- | --- |
| Electron `userData/settings.sqlite` | 是 | 服务器列表、活动服务器、远端凭据、device id |
| `<OLLUPI_HOME>/data/deployment.sqlite` | Sandbox 设置界面会直接按共享 schema 写 | `sandbox_endpoints`、共享模型目录 |
| `<OLLUPI_HOME>/data/store.sqlite` | 否，经 Ollupi 网关 | 身份与用户/运行时数据 |

`SandboxEndpoints` 要求 `deployment.sqlite` 为权限 `0600` 的普通文件；首次使用会从旧 `sandbox-settings.sqlite` 一次性导入 endpoint，旧文件保留。Cloudflare 早期的 portable JSON 或 Safe Storage 记录也会迁入，然后删除旧凭据副本。

## IPC 边界

preload 只暴露明确列出的能力：服务器管理、应用信息、更新、通知、文件夹选择、技能导入、浏览器、模型列表/余额查询、presence 等。工作区文件、Git 和终端不由主进程直接访问，它们走 Renderer → Ollupi gateway → 环境 Sandbox。

内置浏览器是例外：主进程拥有 `WebContentsView`、下载、权限、历史和 Playwright 动作。Renderer 的 device domain 经 IPC 调用 `describe` / `act`，但 device wait 的持久化和 `clientTool/*` 仍走 Ollupi 网关。

## 窗口与安全设置

- Renderer：`sandbox: true`、`contextIsolation: true`、`nodeIntegration: false`。
- 内置浏览器：独立持久分区 `persist:browser`，不与应用页面或 Chrome 共用 Cookie。
- 浏览器自动化用进程内 CDP 适配器，不开放调试端口。
- Cloudflare Access 头只注入活动服务器 host 的请求。
- `app://ollupi` 的 CSP 只放行活动服务器与所需资源。

## 日志与排查

Desktop 管理的本机服务输出写到 Electron logs 目录的 `local-server.log`。本机启动失败先查 runner 端口与认证健康检查，再查 Ollupi 端口和外部 Sandbox 配置；只有 `/healthz` 返回 200 不代表 runner 已经可用。

## 代码位置

| 位置 | 职责 |
| --- | --- |
| `apps/desktop/src/main/index.ts` | 生命周期和装配 |
| `apps/desktop/src/main/localServer.ts` | 本机两个进程与启动顺序 |
| `apps/desktop/src/main/backend/servers.ts` | 服务器列表和 Access 头 |
| `apps/desktop/src/main/backend/backend.ts` | 活动目标状态与拒绝诊断 |
| `apps/desktop/src/main/backend/sandboxEndpoints.ts` | `deployment.sqlite` endpoint schema 与迁移 |
| `apps/desktop/src/main/backend/cloudflare.ts` | Cloudflare endpoint 与旧凭据迁移 |
| `apps/desktop/src/main/ipc.ts`、`preload/index.ts` | IPC 实现与公开面 |
| `apps/desktop/src/main/browser/` | 浏览器原生能力 |
