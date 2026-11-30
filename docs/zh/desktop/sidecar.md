# 本机 Ollupi 与 Mac Sandbox

Desktop 连接本机或远程的 Ollupi。点「在这台 Mac 上开始」时，Desktop 启动随应用发布的 Ollupi 和 Mac Sandbox 两个独立进程。模型、会话与工作区由 Ollupi 管理。命令和文件操作经对应的沙箱提供者执行。

## 启动参数

本机 Ollupi 监听 `127.0.0.1:59188`，Mac Sandbox 监听 `127.0.0.1:59191`。Desktop 为本机网关生成 token，并复用配置表中保存的 runner token。开发构建可用 `OLLUPI_DEV_ENGINE_PORT` 和 `OLLUPI_DEV_SANDBOX_PORT` 换用隔离端口，`OLLUPI_HOME` 可指定数据目录。

Ollupi 运行时的工作区和会话数据保存在 `~/.ollupi`。Cloudflare bridge 和 Mac runner 的 URL 与 token 保存在 `~/.ollupi/data/sandbox-settings.sqlite` 的 `sandbox_endpoints` 表，文件权限为 `0600`。独立 Ollupi 读取同一张表，并跳过 Desktop 回环记录。token 以明文保存。

## 握手

渲染进程通过 Ollupi 的 WebSocket 网关发送 `initialize`。连接同时声明这台设备提供的浏览器工具。Ollupi 回报协议哈希，用于提示客户端和服务器是否匹配。远程 server 用服务器设置里保存的地址和 token 连接。

## 启动顺序

Desktop 从配置表取得 runner token，启动 runner 后做带 token 的健康检查。Ollupi 启动时读取表中的回环地址和 token。Ollupi 就绪后，Desktop 重载窗口并连接网关。切换到外部服务器或退出应用时，Desktop 停止它管理的本机进程。

### 这台机器

Desktop 为已有本机环境使用 runner 的回环接口并沿用原有工作区路径。独立部署的 Mac runner 在 `mac-workspace` 模式支持 GitHub 工作区的检出、命令和文件操作，在 `mac-jobs` 模式支持预配置作业和工作区文件读取。Cloudflare 环境在 bridge 凭据加载后才会出现在可选列表里。

### MCP 服务器

Ollupi 用身份的第一个环境连接配置的 MCP 服务器。该环境不可用时，相关服务器显示连接失败，其余内置工具仍会载入。

## 技能

Desktop 主进程读取用户选择的技能文件夹，界面通过 Ollupi 网关保存技能。技能属于当前身份，由服务器存储。用于新身份的起始技能可通过 `ollupi serve --starter-skills` 配置。

## 代码位置

| 项目 | 代码 |
| --- | --- |
| Desktop | `apps/desktop/src/main/localServer.ts` 启动和停止本机进程，`backend/cloudflare.ts` 保存 bridge 配置 |
| Ollupi | `cmd/ollupi` 启动网关，`sandbox/macrunner` 和 `sandbox/cloudflare` 连接外部提供者 |
| Mac Sandbox | `main.go` 提供独立 runner，`desktop.go` 处理 Desktop 回环接口 |
