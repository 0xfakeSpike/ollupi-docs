# 配置的实现

模型目录、身份和用户设置由 Ollupi 存储。Desktop 主进程在 Electron 数据库保存服务器连接；本机 Mac 与 Cloudflare Sandbox endpoint 则按 Ollupi 的共享 schema 写入 `deployment.sqlite`。用户怎么用，见[配置与数据](/zh/app/config)。

| 在哪 | 放什么 | 谁改 |
|---|---|---|
| Ollupi 的 `data/deployment.sqlite` 中的模型目录（catalog） | 提供方、它们的模型和 API 密钥，所有身份共用 | 运营者经网关 `catalog/set` 整份替换，马上生效 |
| 引擎 store 的 `users` 表 | 有哪些身份和它们的名字 | 运营者经网关 `user/create`、`user/update`；普通连接只能给自己改名 |
| 引擎 store 里每个用户的数据 | 新会话默认的模型、学记忆的模型、权限、MCP 服务器、技能、记忆开关 | 这个身份自己，经网关改，马上生效 |
| `host` 包里的常量 | 名字 `ollupi`，引擎默认的系统提示、全部工具、引擎默认的 32 个槽位（slot） | 改代码 |
| Desktop 的 `userData/settings.sqlite` | 服务器列表、当前服务器、远端凭据和 device id | Desktop 主进程 |
| Ollupi 的 `data/deployment.sqlite` 中的 `sandbox_endpoints` 表 | Cloudflare 和 Mac Sandbox 的 URL、明文 token、根目录，文件权限为 `0600` | Desktop 的「Sandbox 服务」或独立部署的沙箱配置 |

## 为什么这样设计

模型目录和密钥归部署的运营者，所有用户共用。部署配置保存在 `deployment.sqlite`，身份和模型选择保存在 `store.sqlite`。模型目录经网关读写；Desktop 管理的 Sandbox 服务可由主进程直接按同一 SQLite schema 保存。改模型目录不需要重启 Ollupi，改本机 Mac runner 设置下次启动生效，改本机 Cloudflare endpoint 会重启 Desktop 管理的 Ollupi。


## 模型目录

目录存在 `deployment.sqlite` 的 `providers` 和 `provider_models` 两张表里，按位置排序。没选过模型的用户用第一个提供方的第一个模型。后端启动时读目录，目录变了就换上新的模型客户端，正在调用模型的轮次用旧客户端跑完。升级时，旧 store 里的模型目录会迁入部署库。

网关上的方法和通知：

| 名字 | 谁能用 | 做什么 |
|---|---|---|
| `catalog/read` | 运营者 | 读整份目录，带密钥和 `seq` |
| `catalog/set` | 运营者 | 整份替换。用户连接回 `forbidden`（-32022）；引擎的 `account.CheckCatalog` 不通过回 `invalidParams`，目录不变 |
| `catalog/changed` | 发给运营者连接 | 目录换了，带整份目录和 `seq` |
| `model/list` | 所有连接 | 目录展开的模型（不带密钥）、这个用户的默认模型、`seq` |
| `model/changed` | 发给所有连接 | 目录换了之后，这个用户能选的模型和现在的默认：`{data, default, seq}`。用户自己改选择不发这个，界面在设置变了时重读 `model/list` |

目录的每一项：

| 字段 | 含义 | 要求 |
|---|---|---|
| `id` | 提供方名字。模型按 `id/name` 选择，这也是引擎的连接 ID | 1 到 64 个字符，前后无空格，不带 `/`，不重复 |
| `api` | `openai`（任何 OpenAI 兼容接口）、`anthropic`、`gemini` | 三种之一 |
| `baseUrl` | API 地址 | 省略时用客户端的默认地址 |
| `apiKey` | API 密钥 | 不需要密钥的接口可省；`gemini` 必填 |
| `models[].name` | 模型名 | 必填，同一提供方内唯一；每个提供方至少一个模型 |
| `models[].calls` | 这个模型同时最多几个请求，所有用户共用 | 省略用 4，不能为负 |
| `models[].thinking` | 是否请求思考；OpenAI 兼容接口据此发 `enable_thinking` | `anthropic`、`gemini` 省略为开；`openai` 省略时不发 |
| `models[].images` | 模型接受图片，为假时引擎不发图片给它 | 省略为假 |
| `models[].limits` | `context`、`output`、可选的 `input` | `context`、`output` 为正，`input` 不为负 |

## 运营者和身份

Ollupi 启动时要两个密钥，`OLLUPI_GATEWAY_TOKEN` 和 `OLLUPI_OPERATOR_TOKEN`，两个都要有，而且不能相同，否则每个用户都成了运营者。连接的 token 是 `<密钥>.<身份>`：

| token | 连上来是 |
|---|---|
| `<网关密钥>.<身份>` | 这个身份 |
| `<运营者密钥>.<身份>` | 这个身份，同时是运营者 |

`auth.Profiles` 用常量时间比较认出是哪个密钥，返回 `auth.Identity{User, Operator}`；token 里的身份必须是 store 里已有的用户，不认识的一样回 `ErrUnknownToken`，不会当场建。

身份就是 store 的用户：`users` 表的每一行是一个身份，带名字（迁移 0022 的 `users.name`，空就是还没起名，界面显示成"我"），没有颜色。网关上的方法：

| 名字 | 谁能用 | 做什么 |
|---|---|---|
| `user/list` | 运营者 | 所有身份 |
| `user/create` | 运营者 | 建一个身份；部署配置了 `Welcome` 时可提供起始技能 |
| `user/read` | 所有连接 | 自己 |
| `user/update` | 所有连接 | 改名：用户只能改自己，运营者能改任何人，否则回 `forbidden` |
| `user/changed` | 运营者收到所有身份的，用户只收到自己的 | 身份建了、改名了 |

新部署的第一个身份是 `admin`。Desktop 按所选服务器保存运营者或普通用户的连接凭据。切换身份时会重连网关。身份的读写和删除走网关。


## 界面怎么改模型

- `domains/catalog.ts` 在每次连接时 `snapshot('catalog/read', {}, ['catalog/changed'])`，按 `seq` 合并晚到的通知。回 `forbidden` 时记下 `operator: false`，不报错。`saveCatalog` 用 `catalog/set` 整份写回，被拒时提示原因，目录不变。
- `domains/providers.ts` 的每个编辑（加提供方、改模型、删除……）都返回改完后的整份目录。规则跟引擎一致：提供方带着模型一起加；删掉最后一个模型就删掉这个提供方；不能删目录里的最后一个模型（`cannotRemove`、`cannotRemoveProvider` 返回 `lastModel`）。改提供方的名字会改掉它所有模型的连接 ID，选过它们的身份要重新选，删除和改名前的确认里会说。
- `domains/models.ts` 读 `model/list`，再跟着 `model/changed`。
- 模型页（`ModelsSection.tsx`，由 `PlatformScreens.tsx` 的 `ModelsScreen` 套上标题）：运营者连接显示可编辑的提供方卡片，保存后马上生效；非运营者连接显示一条说明和模型列表，只能点星标。星标是这个身份的 `settings/update` 的 `model`，不改目录。

## 部署参数和沙箱

`host.New` 装配引擎时只给 `ollupi.Config` 名字、工具、沙箱提供者、`Hub` 和网关选项：

| 参数 | 值 | 来自 |
|---|---|---|
| 名字 | `ollupi`，引擎用它在 MCP 握手和日志里标识自己 | `host.Name` |
| 系统提示 | 引擎默认 | `Prompt` 留空 |
| 工具 | 全部，没有白名单；桌面端再加内置浏览器 | `Tools` 只追加，不限制 |
| 沙箱 | 独立 Mac runner 或 Cloudflare bridge | `Sandboxes`、`Sandbox` |
| 命令 | 引擎默认：30 秒超时，单次最多 600 秒，没有黑名单 | `Commands` 留空 |
| 槽位 | 32 | `Slots` 留空，取引擎默认 |

命令和文件操作使用会话所在环境的提供者。Desktop 本机模式由独立 Mac runner 执行，Cloudflare 通过部署的 bridge 执行。见[本机 Ollupi 与 Mac Sandbox](/zh/desktop/sidecar#这台机器)。

## 技能

技能不在哪个文件夹里：每个身份的技能存在引擎的 store 里，渲染进程经网关读写（`skill/list`、`skill/read`、`skill/set`、`skill/delete`），`skill/changed` 把改动推给每个窗口。引擎在 `skill/set` 时检查技能，不通过就回 `invalidParams`，界面把原因显示在对话框里；agent 每一步开始时重读技能，所以改完不用重启。

导入技能时，Desktop 主进程用 `readSkillFolder` 读取所选文件夹，界面把结果经 Ollupi 网关保存到当前身份。见[技能](/zh/desktop/sidecar#技能)。

## 协议类型

模型目录、身份、环境和技能的网关类型来自 `@ollupi/protocol`。Desktop 使用 `pnpm protocol:generate` 从引擎协议契约生成类型。

## 代码位置

| 项目 | 路径 | 职责 |
| --- | --- | --- |
| Desktop | `apps/desktop/src/main/backend/servers.ts` | 连接设置、所选服务器和身份 |
| Desktop | `apps/desktop/src/main/backend/sandboxEndpoints.ts` | `deployment.sqlite` 的 endpoint、权限检查与旧库迁移 |
| Desktop | `apps/desktop/src/main/backend/cloudflare.ts` | 保存 Cloudflare URL、明文 token 与基目录；迁移旧的加密记录 |
| Desktop | `apps/desktop/src/main/backend/skills.ts` | 读取所选技能文件夹 |
| Desktop | `packages/protocol/scripts/generate.mjs` | 生成网关类型 |
| Ollupi | `auth/auth.go`、`gateway/owned.go` | 身份认证和运营者权限 |
| Ollupi | `app/catalog.go` | 管理模型目录 |
