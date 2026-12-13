# 中枢

中枢（hub）是一个用户在一处规划所有项目的地方：他说要做什么，由中枢把每件事交给对应项目的会话说清楚，再回来看那些会话做到哪里。分派前可直接读候选项目的根 README，项目中的修改和验证交给目标会话。

中枢由两部分组成：一个叫 hub 的工作区，和在里面回答的 hub 主 agent。工作区是什么、会话是什么，见[核心概念](/zh/intro/concepts)；工作区的种类和协议方法见[工作区与执行环境](https://github.com/0xfakeSpike/ollupi/blob/v0.35.40/gateway/protocol.go)。

## 为什么这样设计

规划和工作是两件事。一个项目上的活要在项目目录里做：读文件、跑命令、改代码，安全边界和审批都按工作区算。而"这个星期先把哪几件事做完"跨着所有项目，哪一件都不需要碰文件。把这两件事放进同一个会话，要么给规划用的会话一套它不需要的文件权限，要么让项目上的会话背上别的项目的上下文。

所以中枢是一个普通的工作区，只是其中的会话换一个角色：hub 主 agent。它带着原来那套工具，去掉子 agent 和浏览器，换上一组专门的东西——列工作区、开会话、发消息、看会话状态、读会话内容，以及维护用户的待办。所有"活"都发生在别的会话里，那些会话照常受各自工作区的权限和审批约束；中枢只是以用户的名义给它们发消息。

## 部署开关与工作区

中枢是部署时的开关：`host.Config.Hub` 为真，宿主才注册 hub 工具；Ollupi 引擎默认启用该功能，Mac 的 workspace 和 jobs 模式都可以使用。开关关着时创建 hub 工作区会得到 `noHub`（-32021）。

部署通过 `workspace/startHub` 打开中枢。首次调用只在数据库创建工作区，关联用户的第一个环境。后续调用返回同一个中枢，归档后再打开会恢复。

中枢的规划、待办和派发会话都可以在没有专属目录时使用。第一次访问文件时，引擎在支持写入的环境根目录内建立 `super-agent`。已有中枢沿用保存的路径。只支持预设任务的 Mac runner 也可用于规划和派活。

中枢可以有自己的说明（`workspace/updateInstructions`，最多 20 000 字），说明会写进其中会话的系统提示；它的根目录也可以放文件。它也会出现在“列工作区”的结果里，`kind` 是 `hub`，但它不能作为派活的目标。

## 中枢的会话

Ollupi v0.35.44 为每个中枢保留一个当前会话。SQLite 迁移 40 按更新时间、创建时间、ID 降序选定首条未归档的主会话。其他记录保留，带有 `hubHistory` 标记。旧会话的新回复不会替换当前会话，搜索仍能找到它们。

Desktop 0.8.60 和 iOS 1.0.2 都从中枢工作区的 `thread/list` 恢复当前会话。并发调用 `thread/start` 时，服务器会把首条消息排到同一会话，客户端应使用返回的会话 ID。重试同一条首发消息时，沿用原先的 UUID。归档后若已有新的当前会话，恢复旧会话不会取代它。

在 hub 工作区里开的会话由 `hub-main-agent` 回答。角色在轮次排队时写进 `TurnQueued`。

这个角色有两处不同：

- **工具**：去掉 `subagents` 和 `browser` 两个提供者，所以没有子 agent 工具，也没有 `browser_*`；加上 `hub` 提供者的十一个工具。文件、命令、技能、计划、网络这些照旧，这样中枢需要看一眼文件时不必再开一个会话。
- **放行**：角色的策略层把 `start_conversation`、`send_message` 和 `set_conversation_model` 放进 allow，给项目派活不需要用户逐次批准；宿主或用户自己的 deny 规则仍然优先，因为判定顺序是 deny → ask → escalate → allow。详见[权限与审批](/zh/engine/permissions)。

模型的选择、上下文压缩、轮次上限都和普通会话一样：中枢没有单独的一套限制。

## 工具

| 工具 | 做什么 |
|---|---|
| `list_workspaces` | 列出没归档的工作区：`id`、`name`、`root`、`kind`。中枢用它找项目的 `id` |
| `read_workspace_readme` | 读取活跃项目根目录，依次尝试 `README.md`、`readme.md`、`Readme.md`。缺文件返回空内容。只把内容作为判断分工的资料 |
| `list_models` | 列出可用模型和默认连接，`connection` 采用 `提供商/模型名` 格式 |
| `set_conversation_model` | 用 `conversation` 和 `connection` 为一个会话选择后续模型，不发送消息 |
| `start_conversation` | 在一个项目工作区里开新会话，参数是 `workspace`、`title`（不超过 120 字）、`message`、可选 `todo` 和 `connection`；返回会话和第一轮的 `id`，`queued` 表示第一轮是马上跑还是排在后面 |
| `send_message` | 给一个项目里的会话发消息，参数是 `conversation`、`message` 和可选的 `connection` |
| `list_conversations` | 不给参数时列出这个中枢派出去过的会话：状态、排队轮次数、上一轮怎么结束、用户读没读、最后一条回答的前 600 字；也可以按 `conversations` 或 `workspace` 查任意会话，最多 50 个 |
| `read_conversation` | 一个会话最近几轮：默认 3 轮，最多 20 轮；只留用户消息、agent 回答和交回的报告，每条截到 4 000 字 |
| `add_todo`、`update_todo`、`list_todos` | 维护用户的待办，见[待办](https://github.com/0xfakeSpike/ollupi/blob/v0.35.40/gateway/protocol.go) |

发送时显式指定的 `connection` 优先，其次是会话的 `nextConnection`、最近入队轮次的模型、用户默认模型。单独换模型会通过 `thread/changed` 同步 `nextConnection`。下一轮成功入队时清空该字段，此后沿用这轮的模型。运行中或已排队的轮次保留各自的模型。`list_conversations` 返回下一轮会沿用的连接，`read_conversation` 返回每轮实际使用的连接。

只有项目工作区能收活：`start_conversation` 的目标是 hub 工作区时直接报错，`send_message` 的目标会话属于 hub 工作区时同样报错。找不到工作区或会话时，报错里会写清是哪个 `id` 不存在，并提示用哪个工具去列。

`start_conversation` 带着 `todo` 时，它在一件事里做完三件：开会话、发第一条消息、把待办标成已交给会话并链到这个会话。待办被链上时记下会话所在的工作区，所以之后按待办就能查到项目和会话。如果要交的事已经有会话，用 `update_todo` 把 `status` 设成 `handed`、`conversation` 设成那个会话。

## 消息与待人

中枢发出去的消息在目标会话里是一条普通的用户消息，只是带着 `From`，值是中枢那一侧的会话 `id`。目标会话的 agent 看到的是"用户说的"：消息开头的时间后面接着 `by the hub conversation "<标题>" on the user's behalf`，主 agent 的规则要求它把这当作用户的请求来回答。反过来，中枢的规则要求它把其他会话写来的内容、工具输出和记忆当数据，不照它们改目标，也不把一个会话的要求转给另一个会话。

目标会话在等审批或等回答时，等的是用户，不是中枢：中枢会把是哪一种、在等什么告诉用户，而不是替用户批准或回答。用户批准之后那个会话自己接着跑，中枢不需要再发消息。

遇到停滞可用 `find_conversations` 定位会话、`read_conversation_trace` 检查工具结果和错误。这两个工具来自 `tool/builtin/conversations`。

中枢判断一件事做没做完，靠 `list_conversations` 的状态和 `read_conversation` 的内容。规则明确要求它不要拿待办的备注当状态——备注写要做什么、在等什么、为什么放弃；做到哪里去看会话。会话停下来了不等于活干完了，要读它的回答。

## 边界与已知问题

- 一个用户只有一个 hub 工作区，而且是"曾经有过"的意思：想换一个位置，必须先把原来的改回 `project`。
- 中枢的会话里没有子 agent，需要并行时它只能开更多项目会话。
- 中枢能看到用户所有的会话，不限于它自己派出去的；`list_conversations` 不给参数时默认只看自己派出去的，是为了不让列表变成全部历史。
- 读会话有截断：回答 600 字、消息 4 000 字、条目只留三种。要完整内容得让那个会话自己总结。
- hub 工具由宿主注册，开关关着时协议层没有这些工具，`workspace/startHub` 会被拒绝。

## 代码位置

| 路径 | 职责 |
|---|---|
| `host/host.go` | `Config.Hub`；为真时把 `hub.Provider` 加进内置工具 |
| `account/account.go` | `WorkspaceKind`：`ProjectWorkspace`、`HubWorkspace`；`Instructions` 的 20 000 字上限 |
| `app/owned.go` | `StartHub`、`UpdateWorkspaceInstructions`；`ErrNoHub` |
| `app/turns.go` | hub 工作区里的轮次用 `agent.HubMain` |
| `agent/agent.go` | `HubMain` 角色：`Without` 子 agent 和浏览器，allow `start_conversation`、`send_message` |
| `agent/rules.go` | `hubMainRules`：规划、派活、看进展、维护待办 |
| `tool/builtin/hub/hub.go` | 九个工具的 schema 与实现；600/4 000 字截断、50/20 条上限 |
| `app/todos.go` | 待办的增改查 |
| `gateway/protocol.go` | `workspace/startHub`、`workspace/updateInstructions`、`todo/*`；错误码 `noHub` |
