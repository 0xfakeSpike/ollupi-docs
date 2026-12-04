# 本机 Ollupi 与 Mac Sandbox

Desktop 连接本机或远程的 Ollupi。点「在这台 Mac 上开始」时，Desktop 启动随应用发布的 Ollupi 和 Mac Sandbox 两个独立进程。模型、会话与工作区由 Ollupi 管理。命令和文件操作经对应的沙箱提供者执行。

## 启动参数

本机 Ollupi 默认监听 `127.0.0.1:59188`，Mac Sandbox 默认监听 `127.0.0.1:59191`。Desktop 为本机网关生成 token。开发构建可用 `OLLUPI_DEV_ENGINE_PORT` 和 `OLLUPI_DEV_SANDBOX_PORT` 换用隔离端口，`OLLUPI_HOME` 可指定数据目录。

Ollupi 的会话和运行状态保存在 `~/.ollupi/data/store.sqlite`；工作区文件在 provider 管理的基目录中。Cloudflare bridge 和 Mac runner 连接保存在 `~/.ollupi/data/deployment.sqlite` 的 `sandbox_endpoints` 表。这份部署库也保存共享模型目录，文件权限为 `0600`，token 和模型 API key 以明文保存。升级时会一次性导入旧的 `sandbox-settings.sqlite`，旧文件会保留。

## 握手

渲染进程通过 Ollupi 的 WebSocket 网关发送 `initialize`。连接同时声明这台设备提供的浏览器工具。Ollupi 回报协议哈希，用于提示客户端和服务器是否匹配。远程 server 用服务器设置里保存的地址和 token 连接。

## 启动顺序

Desktop 启动 runner 后做带 token 的健康检查，再将回环地址和 token 作为本次运行的 ephemeral 连接参数传给 Ollupi，避免覆盖独立部署保存的 `mac` endpoint。Ollupi 就绪后，Desktop 重载窗口并连接网关。切换到外部服务器或退出应用时，Desktop 停止它管理的本机进程。

### 这台机器

打开「设置 → 环境 → 添加环境 → Sandbox 服务配置」，选择服务类型，再一起保存 URL、token 和 Sandbox 基目录。Desktop 管理的本机设置用 `mac-managed` 记录保存；独立 Ollupi 使用 `mac` / `cloudflare` provider 记录，基目录对应 `root_path`。

本机 Mac Sandbox 可以用文件夹选择器，token 留空会沿用已保存的值，首次保存时自动生成。新配置在下次启动本机 Ollupi 时生效。自动检出的仓库位于基目录下的 `<用户 ID>/<环境 ID>/repositories/<owner>/<repo>`。Cloudflare 的基目录位于容器的 `/workspace` 下，保存时会重启本机 Ollupi。Ollupi 的数据目录由 `OLLUPI_HOME` 决定。

本机和独立部署的 Mac runner 使用相同的 `mac-workspace` 接口，支持 GitHub 工作区检出、命令和文件操作。交互式终端由 runner 配置开启，Desktop 为它启动的回环 runner 启用这项能力。本机环境的基目录沿用 `~/.ollupi/users`。Cloudflare 环境在 bridge 凭据加载后才会出现在可选列表里。

### MCP 服务器

Ollupi 用身份的第一个环境连接配置的 MCP 服务器。该环境不可用时，相关服务器显示连接失败，其余内置工具仍会载入。

## 技能

Desktop 主进程读取用户选择的技能文件夹，界面通过 Ollupi 网关保存技能。技能属于当前身份，由服务器存储。用于新身份的起始技能可通过 `ollupi serve --starter-skills` 配置。

## 代码位置

| 项目 | 代码 |
| --- | --- |
| Desktop | `apps/desktop/src/main/localServer.ts` 启动和停止本机进程，`backend/cloudflare.ts` 保存 bridge 配置 |
| Ollupi | `cmd/ollupi` 启动网关，`sandbox/macrunner` 和 `sandbox/cloudflare` 连接外部提供者 |
| Mac Sandbox | `main.go` 启动 runner，`/v1/workspaces/` 提供环境、工作区和终端接口 |
