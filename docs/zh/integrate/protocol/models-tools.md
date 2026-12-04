# 模型、技能、工具与 MCP

客户端用 `catalog/*` 管理部署的模型目录，用 `model/list` 读取当前身份能选的模型；用 `skill/*` 管理这个身份的技能，用 `tool/list`、`mcpServer/*` 查看和修改工具来源。目录、模型、技能和 MCP 的变化都带 `seq` 通知。会话里的工具调用条目按提供方和工具名解读；当前契约给 16 个内置工具的参数或输出定了类型，其余是通用 JSON。模型怎样调用、工具怎样执行，见[模型接入](/zh/engine/models)、[工具](/zh/engine/tools)和[技能与 MCP](/zh/engine/skills-mcp)。

示例来自对本机网关的脚本试验（假模型 `m`、单用户、本机沙箱），省略了 `"jsonrpc":"2.0"`。

## 概念与状态

**模型目录**属于部署，存在 `<Home>/data/deployment.sqlite`。每个提供方是一种 API、地址、密钥和一组模型；连接名是 `<提供方>/<模型>`。只有运营者能用 `catalog/read`、`catalog/set` 读写包含密钥的完整目录。普通连接只从 `model/list` 看到可用模型，不会收到密钥。每个身份在设置里选择新会话默认模型和学习记忆的模型；选项不在目录里时，新会话回退到目录第一项，记忆提炼不调用模型、直接越过轮次。一轮排队时把模型记进 `TurnRow.model`，之后不变。

**工具**按身份分：引擎内置提供方、宿主在 `host.Config.Tools` 里加的提供方、连接设备临时声明的工具，以及这个身份自己的 MCP 服务器，合成一张注册表。桌面浏览器现在是[设备工具](/zh/integrate/protocol/devices)，不再装进服务器 sidecar。每个工具属于一个提供方，条目和工具列表都带它的 ID。`ToolDescriptor.roles` 直接列出哪些 agent 角色能得到它。

**技能**也按身份持久化。一个技能包含名称、说明、版本、指令、文本资源和角色列表；改动后无需重启，从 agent 下一步起生效。`skill/parse` 只解析客户端选中的文件夹，不写库；`skill/set` 才保存。

**MCP 服务器**按用户存在库里，每行是一份 `MCPServerConfig`：名字，加一个 stdio 命令或一个 HTTP 地址。服务器名就是它的提供方 id，它的工具名形如 `<服务器名>__<工具名>`。服务器在这个用户第一次需要工具时启动，stdio 服务器在用户第一个执行环境的沙箱（`Box`）里运行，那个沙箱能给全权时以全权运行，HTTP 服务器经这个 Box 的网络出去；连不上的服务器只是被跳过，它的工具不出现，状态里记下原因。增删改任何一个服务器后，这个用户的服务器全部关掉，下次需要时重新连。

| 名字 | 规则 | 不满足时 |
|---|---|---|
| MCP 服务器名 | `^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$`，不含 `__`，不能和已有工具的提供方 id 重名（`workspace`、`memory` 等） | `mcpServer/set` 返回 `-32602` |
| MCP 工具的完整名 `<服务器>__<工具>` | `^[A-Za-z0-9_-]{1,64}$`，这是模型 API 接受的工具名；参数 schema 要是对象且能解析 | 这个工具不交给 agent，记进 `MCPServerStatus.skippedTools` |
| 内置工具名 | 不含 `__` | 生成契约时失败 |

因为内置工具名不含 `__`，而 MCP 工具名总含 `__`，客户端只看工具名就能分出是不是 MCP 工具；提供方另见条目的 `server`。

::: info 演进
v0.12.1 的 MCP 服务器由宿主在配置里给出，所有用户共用，协议里只能看状态。`3580e6f` 把服务器按用户存进数据库，加了 `mcpServer/set`、`mcpServer/delete` 和 `mcpServer/changed`，`mcpServer/list` 改成同时给配置和状态；环境变量和请求头的值按原样使用，不再展开 `${NAME}`。
:::

## 典型流程

客户端连上之后读一次目录，之后按需刷新：

```json
→ {"id":10,"method":"model/list","params":{}}
← {"id":10,"result":{"data":[{"name":"m","connection":"main/m"}],"default":"main/m","seq":20}}
→ {"id":11,"method":"mcpServer/list","params":{}}
← {"id":11,"result":{"data":[],"seq":20}}
```

加一个 stdio 服务器。网关先发 `mcpServer/changed`，再原样回复这份配置：

```json
→ {"id":12,"method":"mcpServer/set","params":{"name":"broken","command":"ollupi-no-such-mcp-command","env":{"TOKEN":"abc"}}}
← {"method":"mcpServer/changed","params":{"name":"broken","server":{"name":"broken","command":"ollupi-no-such-mcp-command","env":{"TOKEN":"abc"},"roles":["full-main-agent","compact-main-agent","general-sub-agent","hub-main-agent"]},"seq":21}}
← {"id":12,"result":{"name":"broken","command":"ollupi-no-such-mcp-command","env":{"TOKEN":"abc"}}}
```

再列一次，这次引擎先去连它，状态里写着为什么没连上：

```json
→ {"id":13,"method":"mcpServer/list","params":{}}
← {"id":13,"result":{"data":[{"name":"broken","command":"ollupi-no-such-mcp-command","env":{"TOKEN":"abc"},
    "roles":["full-main-agent","compact-main-agent","general-sub-agent","hub-main-agent"],
    "status":{"name":"broken","connected":false,"tools":0,"error":"workspace: executable \"ollupi-no-such-mcp-command\" is not on PATH"}}],"seq":21}}
```

几种被拒的配置：

```json
→ {"id":14,"method":"mcpServer/set","params":{"name":"workspace","command":"x"}}
← {"id":14,"error":{"code":-32602,"message":"invalid MCP server: \"workspace\" names tools this agent already has"}}
→ {"id":15,"method":"mcpServer/set","params":{"name":"both","command":"x","url":"https://example.com/mcp"}}
← {"id":15,"error":{"code":-32602,"message":"invalid MCP server: give either a command (stdio) or a URL (HTTP)"}}
→ {"id":16,"method":"mcpServer/set","params":{"name":"a__b","url":"https://example.com/mcp"}}
← {"id":16,"error":{"code":-32602,"message":"invalid MCP server: the name \"a__b\" must be 1 to 32 letters, digits, '-' or '_', start with a letter or digit, and not contain \"__\""}}
```

删除，再删一次：

```json
→ {"id":80,"method":"mcpServer/delete","params":{"name":"broken"}}
← {"method":"mcpServer/changed","params":{"name":"broken","server":null,"seq":22}}
← {"id":80,"result":{}}
→ {"id":81,"method":"mcpServer/delete","params":{"name":"broken"}}
← {"id":81,"error":{"code":-32004,"message":"store: MCP server broken: store: not found"}}
```

`tool/list` 返回这个身份当前工具注册表，下面只留一个示例：

```json
{"provider":"workspace","name":"read_file","description":"Read a text file, its lines numbered. …",
 "annotations":{"title":"Read file","readOnlyHint":true,"destructiveHint":false,"openWorldHint":false},
 "input_schema":{"additionalProperties":false,"properties":{"limit":{…},"offset":{…},"path":{…}},"required":["path"],"type":"object"}}
```

## 部署模型目录

`catalog/read` 和 `catalog/set` 只允许运营者连接调用，普通连接返回 `-32022`。`catalog/read` 返回 `{data: ModelProviderRow[], seq}`；每个提供方包含 `id`、`api`（`openai` / `anthropic` / `gemini`）、可选 `baseUrl`、`apiKey` 和 `models`。模型包含 `name`、可选并发 `calls`、`thinking`、`images` 和 `limits`（上下文与输出上限）。

`catalog/set` 用 `data` **整份替换**目录。提供方 ID 不能含 `/` 且须唯一；每个提供方至少一个模型，同一提供方不能重名；API、密钥和 limits 必须合法。任何一项不合法时整次返回 `-32602`，旧目录保持不变。成功后运营者收到 `catalog/changed`，所有相关用户连接收到按自己设置计算的 `model/changed`；正在进行的模型请求继续使用原客户端，新轮次使用新目录。

## 方法

### model/list

无参数。

| 结果字段 | 类型 | 说明 |
|---|---|---|
| `data` | `Model[]` | 宿主配置的全部模型，按配置顺序 |
| `default` | string | 当前身份为新会话选择的 `connection`；不可用时为目录第一项 |
| `seq` | integer | 这份列表所对应的提交序号 |

目录为空时 `data` 是 `[]`、`default` 为空。目录或身份模型设置变化后发 `model/changed`，载荷与列表相同并带 `seq`；客户端按 `seq` 替换，不必重启或重连。

客户端在 `turn/start` 的 `connection` 参数里选模型。引擎按这个顺序决定一轮用哪个模型：

| 顺序 | 用哪条连接 |
|---|---|
| 1 | `turn/start` 传了 `connection`，按原样比对，不去空白 |
| 2 | 没传时，这个会话最后一轮用的连接 |
| 3 | 新会话，用 `model/list.default`（身份设置仍有效时是设置值，否则目录第一项） |

定时任务发出的一轮没有 `connection`，按 2、3 选。选出的连接不在列表里时返回 `-32602`：

```text
invalid message: connection "nope" is unavailable; restore it in Settings or select another model
```

这种情况在宿主删掉一个模型之后最常见：老会话的上一轮还记着那条连接，`turn/start` 不带 `connection` 就会失败，客户端要让用户换一个模型。

选出的模型 `images` 不为真时，带图片的消息返回 `-32602` `invalid message: model <名字> does not accept images; pick a model that does`；这个会话里已经有过图片时，不带图片的消息也会被拒：`this conversation shows the model images, and model <名字> does not accept them; pick a model that does`，因为之前的图片每一轮都会再发给模型。一条消息估算超过这个模型输入上限的 25%（至少 256 token）时也返回 `-32602`，提示改用附件发送。

### tool/list

无参数。

| 结果字段 | 类型 | 说明 |
|---|---|---|
| `data` | `ToolDescriptor[]` | 这个用户注册表里的全部工具，包括 MCP 工具和延迟加载的工具，按 `provider`、再按 `name` 排序 |

列的是注册表，不按权限过滤：deny 规则去掉的工具、记忆开关关掉后的 `memory_search`、子 agent 才用得到的工具都在里面。模型实际拿到哪些，要再经过各层权限和角色，见[权限](/zh/integrate/protocol/permissions)。

这个用户第一次调用时，引擎要先连上他的 MCP 服务器才能建出注册表，各服务器并行连，每个最多等 30 秒。之后的调用直接返回，直到他增删改服务器或某个服务器断开。

取注册表失败时返回 `-32000`，比如两个提供方给出了同名工具；详情只在服务端日志里。回复可能很大：每个工具都带完整的 `input_schema`。用 `coder/websocket` 的 Go 客户端要先调大读上限，见[传输](/zh/integrate/protocol#传输)。

### mcpServer/list

无参数。

| 结果字段 | 类型 | 说明 |
|---|---|---|
| `data` | [`MCPServer[]`](#mcpserver) | 这个用户的 MCP 服务器，按名字排序，每个带配置和状态 |

和 `tool/list` 一样，第一次调用会先连这个用户的全部服务器，可能要等。结果里有 `env` 和 `headers` 的原值，令牌之类的秘密也在里面，客户端显示时要自己遮住。读库或打开用户第一个环境的沙箱失败时返回 `-32000`。

### mcpServer/set

| 参数 | 类型 | 说明 |
|---|---|---|
| `name` | string | 服务器名，见[概念与状态](#概念与状态)的规则；已有同名的就整份替换 |
| `command?` | string | stdio 服务器的程序，在用户第一个环境的沙箱里按 `PATH` 找 |
| `args?` | string[] | 只能和 `command` 一起给 |
| `env?` | object | 程序的环境变量，只能和 `command` 一起给，值按原样传 |
| `url?` | string | HTTP 服务器的地址（Streamable HTTP） |
| `headers?` | object | 每个请求带上的头，只能和 `url` 一起给 |

`command` 和 `url` 必须正好给一个。结果是原样的这份 `MCPServerConfig`，同时发 `mcpServer/changed`。存下来不等于连得上：配置只检查格式，命令找不到、地址连不通都要等下一次 `mcpServer/list` 或一轮用到工具时才知道。

| 错误 | 什么时候 |
|---|---|
| `-32602` `invalid MCP server: …` | 名字不合规则或和已有提供方重名；`command` 和 `url` 都给或都没给；`args`、`env` 配了 `url`；`headers` 配了 `command` |
| `-32000` | 写之前取这个用户的工具清单失败 |

### mcpServer/delete

| 参数 | 类型 | 说明 |
|---|---|---|
| `name` | string | 服务器名 |

结果是 `{}`，同时发 `server` 为 `null` 的 `mcpServer/changed`。服务器不存在时返回 `-32004`。指向这个服务器的权限规则不会跟着删掉，见[权限的边界](/zh/integrate/protocol/permissions#错误与边界)。

## 技能

| 方法 | 参数 | 结果 |
|---|---|---|
| `skill/list` | 无 | `{data: SkillRow[], seq}`，行含名称、说明、版本、角色、文件摘要和 digest |
| `skill/read` | `name` | 完整 `instructions` 和文本 `files` |
| `skill/set` | 名称、说明、版本、指令、角色、文件 | `{skill}`；同名整份替换 |
| `skill/delete` | `name` | `{}` |
| `skill/parse` | `folder`、base64 文件列表 | 解析 `SKILL.md` 得到可交给 `skill/set` 的字段，并列出跳过的文件；不落库 |

技能名是 1–64 个小写字母、数字和连字符；说明必填且最多 1024 字符，指令必填、最多 20000 字符和 500 行；至少一个当前 `AgentRole`；最多 200 个 UTF-8 文本文件，总大小（含指令）不超过 2 MiB。`skill/changed` 在保存或删除后发送 `{name, skill, seq}`，删除时 `skill` 为 `null`。

## 通知

| 字段 | 类型 | 说明 |
|---|---|---|
| `name` | string | 服务器名 |
| `server` | `MCPServer` \| null | 写之后的配置和 `roles`，不含运行状态；`null` 表示已删除 |
| `seq` | integer | 这次提交的序号，和 `mcpServer/list.seq` 对齐 |

`mcpServer/set` 和 `mcpServer/delete` 成功后发，在事务提交之后、回复之前，发给这个用户的每一条连接。它不带运行状态：服务器连上、断开都没有通知，客户端要重新调 `mcpServer/list` 看。目录、可选模型和技能分别走 `catalog/changed`、`model/changed`、`skill/changed`；设备上线/离线会改变工具表，但没有 `tool/changed`，需要重新调用 `tool/list`。

工具调用的过程走 `item/changed` 通知，见[一轮与条目](/zh/integrate/protocol/turns)。

## 内置工具的参数和输出

契约的 `builtinTools` 段给 16 个内置工具的参数（`arguments`，对应条目里 `arguments` 文本解析之后的对象）和输出（`output`，对应条目的 `result.output`）：计划、三种子 agent、提问、命令、五个文件工具，以及中枢的五个会话工具。

其余工具调用，包括定时任务、`memory_search`、技能、`read_tool_output`、`web_fetch`、`claude`、中枢的三个待办工具、MCP 和宿主自己的工具，不进契约：客户端把它们当通用调用，显示参数和输出的原始 JSON，不要依赖它们的结构。这些输出是写给模型的，引擎可以随时为模型调整。

| 工具 | 提供方 | 参数 | 输出 |
|---|---|---|---|
| `update_plan` | `plan` | [`Plan`](#plan-和-planstep) | 不进契约，实际是字符串 `Plan updated` |
| `general-sub-agent`、`explore-sub-agent`、`verify-sub-agent` | `subagents` | [`SubagentCall`](#subagentcall) | [`SubagentLaunched`](#subagentlaunched) |
| `request_user_input` | `user_input` | `UserInputRequest` | `UserInputAnswers`，见[审批与提问](/zh/integrate/protocol/approvals) |
| `run_command` | `workspace` | 不进契约，审批时看 `preparedExecution` | [`CommandOutput`](#commandoutput) |
| `edit_file`、`write_file` | `workspace` | 不进契约，审批时看 `preparedExecution` | [`FileOutput`](#fileoutput) |
| `read_file` | `workspace` | `ReadFile` | `ReadFileOutput` |
| `glob` | `workspace` | `Glob` | `GlobOutput` |
| `grep` | `workspace` | `Grep` | `GrepOutput` |
| `list_workspaces` | `hub` | 无参数 | `HubWorkspaces` |
| `start_conversation` | `hub` | `HubStartConversation` | `HubMessageSent` |
| `send_message` | `hub` | `HubSendMessage` | `HubMessageSent` |
| `list_conversations` | `hub` | `HubListConversations` | `HubConversations` |
| `read_conversation` | `hub` | `HubReadConversation` | `HubTurns` |

中枢工具只有宿主开了 hub 时才有，而且只有 hub 工作区里的顶层会话（`hub-main-agent`）能调用，类型的字段见[中枢的工具](/zh/engine/hub#工具)。`builtinTools` 按工具名作键。条目里的 `arguments` 是 JSON **文本**，要客户端自己解析；`result.output` 是工具返回的任意 JSON。

::: info 演进
v0.12.1 只有一个子 agent 工具 `Agent`，输出不进契约。`8c1414f` 把子 agent 工具按角色命名为 `general-sub-agent`、`browser-sub-agent`，`f7c5cb8` 给派发的输出定了类型 `SubagentLaunched`。更早，定时任务的四个工具和 `memory_search` 曾经在契约里，`f4afff2` 把它们移出去，改成通用调用。
:::

### Plan 和 PlanStep

| 字段 | 类型 | 说明 |
|---|---|---|
| `explanation?` | string | 最多 500 字符 |
| `plan` | `PlanStep[]` | 1 到 12 步 |

| `PlanStep` 字段 | 类型 | 说明 |
|---|---|---|
| `step` | string | 1 到 200 字符 |
| `status` | `PlanStepStatus` | `pending`、`in_progress`、`completed`，注意是下划线 |

最多一步是 `in_progress`，违反时这次调用失败。每次调用给出完整的计划，替换上一次的，不是增量，所以客户端只需显示最近一次成功的 `update_plan`。

### SubagentCall

| 字段 | 类型 | 说明 |
|---|---|---|
| `description` | string | 1 到 80 字符，显示给用户，也是子 agent 会话的标题 |
| `prompt` | string | 1 到 20000 字符，交给子 agent 的完整任务 |

三个工具的参数和输出相同。通用子 agent 能使用父会话保留的工具，但没有 `subagents`、`cron`、`hub`；探索子 agent 只读，可用工作区、Web、浏览器、长输出、技能和计划；验收子 agent 同样只读，但没有 Web。它们的角色名分别是 `general-sub-agent`、`explore-sub-agent`、`verify-sub-agent`。

### SubagentLaunched

派发立即完成，输出是：

| 字段 | 类型 | 说明 |
|---|---|---|
| `subagent` | string | 子 agent 会话的 ID，和条目的 `childThreadId` 相同 |
| `description` | string | 子 agent 会话的标题 |
| `note` | string | 给模型的说明：子 agent 自己工作，结束后报告回到这个会话 |

子 agent 的报告是父会话里的一条 `agentReport` 条目，见[一轮与条目](/zh/integrate/protocol/turns)。

### CommandOutput

| 字段 | 类型 | 说明 |
|---|---|---|
| `stdout`、`stderr` | string | 各自最多 沙箱的 `MaxOutputBytes`（默认 1 MiB），超出时保留头尾，中间换成省略提示 |
| `exit_code` | integer | 退出码 |
| `work_dir` | string | 实际的工作目录 |
| `signal?` | string | 被信号终止时的信号名 |
| `truncated?` | boolean | 输出被截过 |
| `sandbox_denials?` | string[] | 沙箱拦下的操作，见[拒绝原因报告](/zh/engine/sandbox#拒绝原因报告) |
| `sandbox?` | string | 关于沙箱的说明；以全权运行时是 `escalated: ran with full access, without the sandbox's limits` |

### FileOutput

| 字段 | 类型 | 说明 |
|---|---|---|
| `path` | string | 改的文件，写法同 [`FileChange.path`](/zh/integrate/protocol/approvals#filechange) |
| `created?` | boolean | 新建的文件 |
| `added`、`removed` | integer | 增删的行数 |
| `diff?` | string | 只在 `edit_file` 上：这次修改的 unified diff，和审批时 `FileChange.diff` 相同；`write_file` 不给 |

`edit_file`、`write_file` 审批时看的 diff 在条目的 `preparedExecution` 里，见[审批与提问](/zh/integrate/protocol/approvals)。

### ReadFile 和 ReadFileOutput

| `ReadFile` 字段 | 类型 | 说明 |
|---|---|---|
| `path` | string | 相对项目根目录或绝对路径 |
| `offset?` | integer | 从 1 开始的行号，默认 1 |
| `limit?` | integer | 1 到 2000 行，默认 2000 |

| `ReadFileOutput` 字段 | 类型 | 说明 |
|---|---|---|
| `path` | string | 显示用的路径：会话在工作区里时，工作区根目录之内是相对路径，之外是绝对路径；不在工作区时是绝对路径 |
| `text?` | string | 带行号的文本，每行形如 `1\t# demo`；单行最多 2000 字符，总共读到约 256 KiB 为止 |
| `startLine?`、`endLine?` | integer | 读到的行范围 |
| `totalLines` | integer | 文件总行数 |
| `totalLinesAtLeast?` | boolean | 文件太大（扫过 64 MiB 后）没有数完，`totalLines` 只是下限 |
| `size` | integer | 字节数 |
| `binary?` | boolean | 不是文本的文件不给 `text`，只给 `binary: true` 和 `mimeType` |
| `mimeType?` | string | |

### Glob 和 GlobOutput

| `Glob` 字段 | 类型 | 说明 |
|---|---|---|
| `pattern` | string | 相对 `path` 的路径模式：`*` 匹配名字的一段，`**` 任意层文件夹，`{a,b}` 二选一 |
| `path?` | string | 搜索的文件夹，默认项目根目录 |

| `GlobOutput` 字段 | 类型 | 说明 |
|---|---|---|
| `path` | string | 显示用的搜索目录，写法同 `ReadFileOutput.path`；`files` 里的路径也一样 |
| `files` | string[] | 按修改时间新的在前，最多 500 个 |
| `truncated?` | boolean | 超过 500 个，或遍历被截断 |
| `skipped?` | integer | 读不了或沙箱禁读而跳过的条目数 |

### Grep、GrepOutput、GrepFile、GrepLine

| `Grep` 字段 | 类型 | 说明 |
|---|---|---|
| `pattern` | string | Go RE2 正则，逐行匹配 |
| `path?` | string | 文件或文件夹，默认项目根目录 |
| `include?` | string | 只搜相对 `path` 匹配这个路径模式的文件 |
| `ignore_case?` | boolean | 不分大小写 |
| `files_only?` | boolean | 只返回匹配的文件，不返回行 |
| `context?` | integer | 匹配行前后各带几行，0 到 10 |

| `GrepOutput` 字段 | 类型 | 说明 |
|---|---|---|
| `path` | string | 显示用的搜索路径，写法同 `ReadFileOutput.path`；`GrepFile.path` 也一样 |
| `files` | `GrepFile[]` | |
| `matches` | integer | 总匹配数 |
| `truncated?` | boolean | 显示的行超过 300 行（`files_only` 时文件超过 500 个），或遍历被截断 |
| `skipped?` | integer | 读不了或沙箱禁读而跳过的条目数；超过 8 MiB 的文件不搜 |

| `GrepFile` 字段 | 类型 | 说明 |
|---|---|---|
| `path` | string | |
| `matches` | integer | 这个文件里的匹配数 |
| `lines?` | `GrepLine[]` | `files_only` 时不给 |

| `GrepLine` 字段 | 类型 | 说明 |
|---|---|---|
| `line` | integer | 行号 |
| `text` | string | 这一行，最多 500 字符 |
| `match?` | boolean | `true` 是匹配行，否则是上下文行 |

## 类型

### Model

| 字段 | 类型 | 说明 |
|---|---|---|
| `name` | string | 发给服务商的模型名 |
| `connection` | string | 连接 ID，`turn/start` 的 `connection` 传它 |
| `thinking?` | boolean \| null | 不出现或 `true`：能关思考的服务商保持思考开着；`false`：关掉 |
| `images?` | boolean | 这个模型收图片 |

### ToolDescriptor

| 字段 | 类型 | 说明 |
|---|---|---|
| `provider` | string | 提供方 id，见[提供方](#提供方) |
| `name` | string | 工具名，权限规则用它，比如 `run_command(git:*)` 里的 `run_command` |
| `description` | string | 给模型看的描述 |
| `annotations` | `Annotations` | 见下表 |
| `input_schema` | object | 参数的 JSON Schema。注意是 snake_case，这是模型那一侧的命名 |
| `roles` | `AgentRole[]` | 角色自身的工具层保留了这个工具的角色；工作区和会话权限仍可再去掉 |

### Annotations

和 MCP 的工具注解同名同义。条目上的 `annotations` 是调用发生时这些注解的快照。

| 字段 | 类型 | 说明 |
|---|---|---|
| `title?` | string | 显示名 |
| `readOnlyHint?` | boolean | 只读。审批策略和并行执行都读它：连续的只读调用一起执行，最多 8 个 |
| `destructiveHint?` | boolean \| null | 可能删除或覆盖东西。引擎不读，只给客户端显示 |
| `idempotentHint?` | boolean | 重复调用结果相同。引擎不读 |
| `openWorldHint?` | boolean \| null | 接触外部世界。**不出现时当作 `true`**，审批策略读它 |

MCP 工具只带服务器给的 `title`、`destructiveHint`、`idempotentHint`；服务器自报的 `readOnlyHint` 和 `openWorldHint` 引擎不采信，不放进来，所以 MCP 工具在审批时总当作会写、会接触外部，见[审批策略](/zh/integrate/protocol/permissions#审批策略)。

### MCPServerConfig

`mcpServer/set` 的参数和同步结果。字段见 [mcpServer/set](#mcpserver-set) 的参数表。

### MCPServer

`mcpServer/list` 的每一项，以及 `mcpServer/changed.server` 的非空形式：`MCPServerConfig` 的全部字段，加 `status?` 和 `roles`。`roles` 是能使用这台服务器工具的 agent 角色；变更通知不带运行时 `status`。

### MCPServerStatus

| 字段 | 类型 | 说明 |
|---|---|---|
| `name` | string | 服务器名，也是它的提供方 id |
| `connected` | boolean | 是否连着；连上后又断开的也是 `false` |
| `tools` | integer | 交给 agent 的工具数 |
| `skippedTools?` | string[] | 名字不合规则、重复或参数 schema 不能用、因此没有交给 agent 的工具，列的是服务器自己给的短名 |
| `error?` | string | 没连上或断开的原因，带服务器 stderr 的末尾 |

`status` 在这个服务器还没被连过时不出现（比如列表和连接之间刚加进来的）。

### 提供方

条目的 `server` 和 `ToolDescriptor.provider` 是同一个东西：工具的提供方 id。

| 提供方 id | 工具 | 谁装 |
|---|---|---|
| `plan` | `update_plan` | 引擎总装 |
| `user_input` | `request_user_input` | 引擎总装 |
| `subagents` | `general-sub-agent`、`explore-sub-agent`、`verify-sub-agent` | 引擎总装 |
| `context` | `read_tool_output` | 引擎总装 |
| `deferred_tools` | `load_tools` | 引擎总装 |
| `memory` | `memory_search` | 引擎总装 |
| `cron` | `create_scheduled_job`、`pause_scheduled_job`、`delete_scheduled_job`、`list_scheduled_jobs` | 引擎总装 |
| `tool_registry` | `list_tool_providers`、`list_tools_for_provider` | 引擎总装 |
| `skills` | `list_skills`、`activate_skill`、`read_skill_resource` | 引擎总装；内容来自当前身份存在数据库里的技能 |
| `workspace` | `run_command`、`claude`、`read_file`、`glob`、`grep`、`edit_file`、`write_file`，在会话的执行环境里运行 | 引擎总装 |
| `web` | `web_fetch`，经会话所在环境的 Box 出网 | 引擎总装 |
| `hub` | `list_workspaces`、`start_conversation`、`send_message`、`list_conversations`、`read_conversation`、`add_todo`、`update_todo`、`list_todos` | 宿主开了 `host.Config.Hub` 时 |
| 宿主自己的 id | 宿主通过 `host.Config.Tools` 加的提供方 | 宿主 |
| 设备声明的 id | 例如桌面端连接声明的浏览器工具 | 在线设备，见[设备与客户端工具](/zh/integrate/protocol/devices) |
| MCP 服务器名 | 这个服务器的工具 | 用户 |

客户端要按 `tool/list` 实际返回的来，不同宿主装的不一样。

契约里另有一个 `providers` 段，只有 `cron`、`skills`、`memory` 三个。它不是全部提供方：上表里的 `workspace`、`plan`、`web` 等都不在里面。客户端不要拿它判断一个 `server` 合不合法。

::: info 演进
`providers` 段原来只有 `cron` 和 `skills`，`e5dbf12` 加入 `memory`。
:::

## 错误与边界

| 错误码 | 本模块里的触发条件 |
|---|---|
| `-32602` | 模型目录、技能或 MCP 服务器配置不合法；`turn/start` 选的连接不存在、模型不收图片、消息太长 |
| `-32004` | 读取/删除的技能或 MCP 服务器不存在 |
| `-32022` | 普通连接调用 `catalog/read` 或 `catalog/set` |
| `-32000` | 模型客户端无法建立；取工具注册表失败；数据库或沙箱暂时不可用 |

边界：

- **MCP 连接状态不推送。** 配置、目录、模型列表和技能都有通知，但 MCP 服务器“连上/断开”没有；客户端要重新调 `mcpServer/list` 看。
- **目录属于部署，选择属于身份。** 完整目录和密钥只有运营者可见；`model/list.default`、技能、工具和 MCP 服务器按身份。宿主仍可用 `ClientFor` 把某个身份的请求路由到自己的账户，但这不改变协议里的目录和连接名。
- **秘密明文往返。** MCP 服务器的 `env` 和 `headers` 存在库里，`mcpServer/list`、`mcpServer/set` 的回复和 `mcpServer/changed` 都带原值。
- **改一个服务器，全部重连。** 增删改任何一个服务器都会关掉这个用户的全部 MCP 连接，下一次需要工具时重新连；正在进行的 MCP 调用随连接一起中断。
- **工具输出不稳定。** `builtinTools` 以外的输出随时可能为模型调整，客户端只当 JSON 显示。

## 代码位置

| 路径 | 职责 |
|---|---|
| `gateway/owned.go` | 模型目录、模型列表、技能、工具和 MCP 方法 |
| `gateway/server.go` | 把变更流转成目录、模型、技能和 MCP 通知 |
| `gateway/protocol.go`、`gateway/wire.go` | 协议类型与行类型 |
| `gateway/schema_test.go` | `builtinTools`、`providers` 两段契约，内置工具名不含 `__` 的检查 |
| `app/catalog.go`、`app/skills.go`、`app/app.go` | 目录整份替换、技能校验、`Models`、`Tools`、`pickModel` |
| `host/models.go` | 监听目录变化、为每个模型建立/复用客户端，保持在途请求 |
| `app/turns.go` | `fits`：图片和消息长度的检查 |
| `app/owned.go` | `MCPServers`、`SetMCPServer`、`DeleteMCPServer` |
| `account/account.go` | `MCPServer`、`MCPStatus`、`MCPServer.Check`：服务器名和传输方式的规则 |
| `host/host.go`、`host/models.go` | 内置提供方的装配，模型列表的启动检查 |
| `tool/kit/kit.go` | 注册表：提供方和工具名唯一，按提供方和名字排序，`tool_registry` |
| `tool/tool.go` | `Spec`、`Annotations`、`OpenWorld` |
| `tool/mcp/servers.go`、`tool/mcp/session.go` | 按用户连服务器、改动后全部关掉、状态、工具名规则、`skippedTools`、不采信只读标注 |
| `pkg/llm/chat.go` | `Model` |
| `tool/builtin/plan/plan.go` | `Plan`、`PlanStep` 的校验 |
| `tool/builtin/subagent/subagent.go`、`run/tools.go` | `SubagentCall`、`Launched` |
| `tool/builtin/workspace/execution.go`、`files.go`、`read.go` | `CommandOutput`、`FileOutput`、读取和搜索工具的参数、输出和上限 |
