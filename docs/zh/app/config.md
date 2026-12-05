# 配置与数据

Desktop 可以使用自己启动的本机 Ollupi，也可以连接远端 Ollupi。先分清数据属于哪一边：会话、模型与 Sandbox 配置属于当前 Ollupi 部署；服务器列表、这台 Mac 的浏览器和界面偏好属于 Desktop 设备。

## Ollupi 数据

本机模式默认使用 `~/.ollupi`，可在启动 Desktop 前用 `OLLUPI_HOME` 改到别处：

| 位置 | 内容 |
| --- | --- |
| `data/store.sqlite` | 身份、会话、轮次、记忆、待办、技能、MCP、用户设置和运行状态 |
| `data/deployment.sqlite` | 所有身份共用的模型目录、API key、Sandbox endpoint、token 与基目录 |
| `attachments/` | 消息附件 |
| `users/` | Desktop 管理的 Mac runner 默认基目录；环境和 GitHub checkout 在这里按身份与环境分开 |

两个 SQLite 在运行时可能有 `-wal` 和 `-shm`，不要只复制主文件做热备份。要备份或搬迁，先退出 Desktop 或停止独立 Ollupi，再一起复制 `data/` 与 `attachments/`。

`deployment.sqlite` 要是权限 `0600` 的普通文件。模型 API key 与 Sandbox token 在其中以明文保存；`~/.ollupi/data` 应只让运行 Ollupi 的账户读取，也不能放进任何工作区。

## Desktop 设备数据

这些文件在 `~/Library/Application Support/Ollupi`，不随 `OLLUPI_HOME` 移动：

| 位置 | 内容 |
| --- | --- |
| `settings.sqlite` | 已保存的 Ollupi 服务器、当前服务器、网关与 Access 凭据、device id |
| `browser-permissions.json` | 各站点的浏览器权限 |
| `bookmarks.json` / `history.json` | 内置浏览器收藏与历史 |
| `Partitions/browser/` | 内置浏览器 Cookie 和登录状态 |
| `update/` | 下载中的更新 |

主题、配色、语言、通知开关、面板宽度和部分草稿状态存在 Renderer 的本地存储，也只属于这台 Mac。

远端网关 token 与 Cloudflare Access Client Secret 在 `settings.sqlite` 中也是明文。它们不会写入远端 `deployment.sqlite`；反过来，远端的模型 key 和 Sandbox token 也不会复制到 Desktop 数据库。

## 首次启动

点 **在这台 Mac 上开始** 后，Desktop 先启动 `ollupi-sandbox-macos`，再启动 `ollupi serve`。全新 `store.sqlite` 会有第一个 `admin` 身份，但全新 `deployment.sqlite` 没有模型；先到 **模型** 添加提供方。

本机两个默认端口是：

- Mac Sandbox：`127.0.0.1:59191`；
- Ollupi gateway：`127.0.0.1:59188`。

端口、runner token 和基目录可以在 **设置 → 环境 → 添加环境 → Sandbox 服务配置** 修改。本机 Mac 设置下次启动本机 Ollupi 生效；Cloudflare 设置保存后会重启 Desktop 管理的 Ollupi。

## Sandbox 服务与环境

Ollupi 自己不在服务器进程里执行工作区命令。每个环境属于一个外部 provider：

| Provider | 当前用途 |
| --- | --- |
| Mac Sandbox | GitHub checkout、文件、命令、Git、可选终端；Desktop 本机模式自动启动 |
| Cloudflare | 由 bridge 提供容器环境，根目录必须是 `/workspace` 或其子目录 |

Desktop 管理的 runner 默认以 `~/.ollupi/users` 为基目录，开启托管工作区和终端，并拒绝读取 `~/.ollupi/data`。更改共享基目录不会搬动已有 checkout；新环境和新 checkout 使用新位置。

独立部署的 Mac runner 是否允许终端与 host access 由 runner 配置决定。远端 Desktop 不能直接替服务器写 Cloudflare endpoint；要在服务器部署侧准备 `deployment.sqlite` 或用启动变量配置。

## 工作区与 checkout

添加工作区时填写 GitHub 仓库 URL。工作区记录仓库身份，不永久绑定一个本机文件夹。会话选择环境后，Ollupi 在打开项目文件、终端或运行 agent 时准备该环境里的 checkout；同一个工作区可在多个环境有不同路径。

私有仓库的 SSH key 或 GitHub 凭据要配置在 runner 所用的 macOS 账户里，不存在 Desktop Renderer 中。

## 模型和身份

模型提供方、API key、模型能力与限制存在 `deployment.sqlite`，由运营者连接经 `catalog/read` / `catalog/set` 管理。所有身份看到同一模型目录，每个身份在 `store.sqlite` 里选择自己的新会话默认模型和记忆模型。

连接 token 是 `<secret>.<profile>`：

| token | 权限 |
| --- | --- |
| `<OLLUPI_GATEWAY_TOKEN>.<profile>` | 该身份的普通连接 |
| `<OLLUPI_OPERATOR_TOKEN>.<profile>` | 该身份，同时具有模型目录与身份管理权限 |

新部署的身份是 `admin`。profile 必须已经存在；随便在 token 后写一个名字不会自动开户。

## 连接远端

在 **设置 → 服务器** 添加：

- `wss://` 地址，或 SSH 端口转发后的回环 `ws://127.0.0.1:<端口>`；
- `<secret>.<profile>` 网关 token；
- 如果前面有 Cloudflare Access，再填 Service Token 的 Client ID / Secret。

切换服务器会重载窗口并重连，Desktop 管理的本机 Ollupi 与 runner 会停止。内置浏览器仍在当前 Mac 上，通过 device tools 给所选服务器使用；工作区文件和终端则在远端部署的 Sandbox 中。

## 升级与迁移

beta.40 起，部署配置的权威文件是 `data/deployment.sqlite`：

- 旧 `store.sqlite` 里的模型目录会迁出到部署库；
- 旧 `sandbox-settings.sqlite` 的 endpoint 一次性导入，源文件保留；
- 更早的 `data/cloudflare-sandbox.json` 和 Desktop Safe Storage 记录在能解密时迁入，再删除旧凭据副本。

迁移前先备份。需要回退旧版本时，恢复升级前的整套数据库，不要让新旧程序交替写同一份库。

## 从头开始

若确实要重置本机部署：退出 Desktop，把 `~/.ollupi` 整体改名为备份，再重新打开并点 **在这台 Mac 上开始**。这会让本机身份、会话、模型、Sandbox endpoint 和附件都暂时消失，但不会删除 Electron 的服务器列表与浏览器登录态。要连同设备状态重置，必须另行备份并处理 `~/Library/Application Support/Ollupi`，不要混为同一个操作。

## 代码位置

| 位置 | 职责 |
| --- | --- |
| Ollupi `store/sqlite/` | `store.sqlite` |
| Ollupi `store/sqlite/deployment.go`、`sandbox/endpoints/` | `deployment.sqlite` |
| Desktop `apps/desktop/src/main/db.ts` | Electron `settings.sqlite` |
| Desktop `apps/desktop/src/main/backend/sandboxEndpoints.ts` | endpoint schema 与旧库导入 |
| Desktop `apps/desktop/src/main/localServer.ts` | 本机 runner 与 Ollupi 配置 |
| Desktop `apps/desktop/src/main/backend/servers.ts` | 服务器列表和远端凭据 |

## 桌面外观 {#appearance}

打开 **设置 → 外观**，可以预览并选择石与苔、暮色或星轨。星轨在新会话页用细线绘出天问二号与小行星 2016 HO3，侧栏有星点和轨道。明暗可以跟随系统，也可以固定为浅色或深色。选择会保存在这台 Mac 上。
