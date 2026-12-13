# 上下文管理

为什么会话还能向上翻，模型却需要重新读文件？界面读的是持久化历史，模型看到的是本次请求能装下的内容。裁剪和压缩都保留原日志。要知道当时发了什么，查[模型调用记录](/zh/engine/traces)。

## 为什么这样设计

长对话中，先前的工具输出通常比新要求更容易缩短。引擎优先保留尚未处理的输入，把能替换的较早历史整理成摘要。摘要本身也要调用模型，会消耗时间和 token。

## 窗口预算

每个模型在连接上声明 `llm.Limits`（`pkg/llm/limits.go`）：`Context`、`Output`、`MaxInput`（模型自己的输入上限，只有比窗口小时才填）。

```text
reserve = min(Output, Context / 4)
input   = min(Context - reserve, MaxInput)   （MaxInput > 0 时）
answer  = min(Output, max(reserve, Context - 估算输入))
```

`reserve` 为回答预留，输出上限高的模型最多让出窗口的四分之一。`answer`（`Limits.Answer`）给要声明回答上限的 API：Anthropic 的 `max_tokens` 和 Gemini 的 `MaxOutputTokens` 取它，按当次估算的输入收紧；OpenAI 兼容接口也发送 `max_tokens`。`Context`、`Output` 必须为正，`MaxInput` 不能为负。

`prompt.NewWindow(model, limits)` 只记模型名和 `limits.Input()`，之后所有预算从这个 `input` 算出；`Limits` 怎么声明见[模型接入](/zh/engine/models#每模型配置项)。

从 `input` 派生的份额用 `percentOf(input, pct) = max(256, input * pct / 100)`。以 `input = 119808` 为例：自动压缩阈值（`CompactAtTokens`）80%（95846），常规压缩要求可替换部分至少占 10%；一次回答的全部工具结果 25%，全部工具定义（`toolsFit`）10%，技能目录 4%，技能内容（`artifactBudget`）15%；记忆快照（`MemoryBudget`）`min(3200, percentOf(input, 2))`；单条用户消息 `max(256, input * 25 / 100)`（`app/turns.go`），超限的消息在进日志前被拒绝，错误提示把长文本作为文件附件发送。

### Token 估算

`llm.EstimateTokens`（`pkg/llm/tokens.go`）不用分词器：每 4 个 ASCII 字符算 1 个 token，每个非 ASCII 字符算 1 个；消息和工具定义按缩进 JSON 估算，图片和文件加上附件上记录的 `Tokens`。

校准只参考同连接、同模型、同类请求的用量。上报值低于估算时不下调。若普通请求沿用前缀且长度增长，用估算加上一次低估的差值；其他可比请求按比例向上校正。压缩请求单独校准。见 `prompt/window.go` 的 `calibration`。

## 组装消息

`Window.Build` 的输入是 `prompt.Context`（条目、模型回答、系统提示词、工具定义）；条目由 `prompt.Transcript(view)` 取出：已结束的轮次和当前轮次的全部条目，按轮次分组，后面还没开始的轮次不算。

| 条目 | 渲染成 |
|---|---|
| 最新的 `memoryContext` | 第一条 user 消息，内容是快照 |
| 最新的 `contextCompaction` | 一条 user 消息，内容是压缩历史；从摘要覆盖的确切条目之后继续渲染 |
| `userMessage` | user 消息，开头加 `[sent ...]` 时间（来自 `StartedAt`），附件作为 parts |
| `notice`、`error` | 分别是原文和跳过；后者是失败的模型调用 |
| `agentReport` | user 消息，开头标明由哪个调用启动、什么状态，正文按单个工具结果裁剪 |
| 同一 `Response` 的 `reasoning`、`agentMessage`、`toolCall` | 一条 assistant 消息，每个工具调用再加一条 tool 消息 |

没有正文也没有工具调用的 assistant 消息整条跳过；`Native` 原样带上供同类服务商回放（[模型接入](/zh/engine/models#思考内容和签名回放)）。系统提示词里没有当前时间，规则让模型取这些时间里最新的作为当前时间；中枢会话替用户发的消息在时间后接 ` by the hub conversation "<标题>" on the user's behalf`。

## 工具输出裁剪

工具结果完整写在日志里（`ToolResult`），每次组装按预算裁剪，同一个结果在不同请求里长度可以不同；这是三层输出截断的最后一层，见[工具系统](/zh/engine/tools#输出交给模型)。`prompt.OutputText` 把结果变成文字（字符串去首尾空白，其他转缩进 JSON），`read_tool_output` 也用它。

同一回答的工具结果共享预算。窗口紧张时可以缩短旧输出，保留首尾和读回位置。检查详细证据时，按提示使用 `read_tool_output` 取回所需区段。缩短只影响这次模型输入，工具本身设置的输出上限仍然有效。

技能内容随 `activate_skill` 的结果进上下文（`ToolResult.Artifacts`），渲染和预算的规则见[技能与 MCP](/zh/engine/skills-mcp#技能怎样进入一轮)。

## 自动压缩

### 触发条件

1. `Window.Next` 估算并校准输入。超过 80% 且仍在硬上限内时，先试着用更短的旧工具输出重放。能回到阈值以内就直接使用。
2. 仍超过 80% 时，只计算可以替换的较早历史。系统提示、工具定义、记忆、上次摘要和尚未读取的输入都不算。常规压缩要求这部分至少占预算的 10%。超过硬上限时，只要有可替换历史就可尝试压缩。
3. 摘要请求预算约为输入的 40%，从旧到新取连续片段。单次交换过大时截取内容。前一份摘要与新片段合并，可能经过多次请求才追上。

### 压缩之后保留什么

最近轮次的目标预算为 20%，尽量按整轮保留。长轮次至少保护最新交换和未处理的输入。摘要记录覆盖终点，回放按该条目的位置继续。排队消息可能与当前回复交错，单凭日志序号大小会漏掉内容。

例子：刚上传一份文件，紧接着补充“只比较最后两列”。即使发生压缩，也要保留尚未读过的文件与补充说明。若先前摘要和工具输出都已缩短，当前输入加固定内容仍超限，调用会报错。减少附件、拆分问题或调整模型，反复重试同一请求没有帮助。

## 系统提示词

`Window.SystemParts` 把各段用空行连起来，从最稳定到最不稳定，其他会话和子 agent 的请求因此能共享缓存前缀。

| 顺序 | 段 | 什么时候有 |
|---|---|---|
| 1 | agent 提示词 | 角色回答用户时（`Role.AnswersUser`，即三种主 agent）；`host.Config.Prompt`，空时用默认的个人助手提示词，名字取 `host.Config.Name` |
| 2 | 角色规则 | 总有，`Role.Rules`（`agent/rules.go`） |
| 3 | `# WORKSPACE INSTRUCTIONS` | 会话在工作区里且 `Instructions` 不为空。固定一句 `The user set these instructions for every conversation in this workspace. Follow them, within Safety.` 加原文；上限 20000 字符（`maxInstructionsRunes`），超限保存时就报错 |
| 4 | `# AVAILABLE SKILLS` | 这个角色装了技能 |
| 5 | `# DEFERRED TOOLS` | 有延迟加载的工具 |
| 6 | `# ENVIRONMENT` | 这一轮能用工作区工具；写明命令和文件改动在哪个执行环境里、不在项目里时 `work_dir` 是环境的哪个文件夹、沙箱的限制（`Box.Summary`），以及能不能、怎样用 `sandbox_permissions` 申请全权 |
| 7 | `# PROJECT` | 会话属于工作区且这一轮能用工作区工具；写明项目路径 |

第 3 段对所有角色都有，包括子 agent，所以工作区的约定对交给子 agent 的活也生效；它只是提示词，不参与权限判定，见[工作区](/zh/engine/workspace)。`# ENVIRONMENT` 和 `# PROJECT` 都要求这一轮真有 `workspace` provider 的工具（`run.input` 在发出和延迟的工具里找），工作区工具被权限拿掉时没有这两节。`# ENVIRONMENT` 的文字由 `host` 按会话的环境现写（`workspace.Describe`），要先打开那个环境的沙箱，所以环境的沙箱最晚在它的会话第一次带着工作区工具调模型之前建出来；打开失败时这一轮以 `run: the environment of the conversation: ...` 失败，见[提供者与执行环境](/zh/engine/sandbox#提供者与执行环境)。工具的描述对所有会话相同，随环境变化的说明只在这一节里。

每个角色的规则都有 `Safety` 一节，安全规则不依赖 agent 提示词。主 agent 的规则以 `Final answer` 收尾，子 agent 的以 `Report` 收尾；子 agent 不带 agent 提示词，规则开头说明它是子 agent、回复是给启动它的 agent 的报告。技能按角色装在 `host.Config.SkillsDir` 下每个角色自己的子目录，目录超过输入预算的 4% 时从末尾删。系统提示词每次调用前重新写（`run.input`），每次都重读技能目录；输入不变时文字逐字节相同，缓存照常命中，运行中途出现或消失的工具、新装的技能从下一次请求起出现，代价是一次缓存失效。

## 延迟加载工具

工具定义也占输入预算。工具太多或输入预算很小时，一部分工具只列名字，模型用到时用 `load_tools` 载入，只往列表末尾追加，请求开头不变。见[工具系统](/zh/engine/tools#延迟加载)。

## 精简模式

一轮排队时 `app` 按这一轮的输入预算选主 agent 的角色（`agent.MainRole`）：`input` 小于 16384（`compactBelowTokens`）用 `compact-main-agent`，否则 `full-main-agent`，角色记在这一轮上、之后不变。完整的规则和工具列表约 8k token，这样的模型放不下，见[精简模式](#精简模式)。hub 工作区里的会话不走这一条：`app.queue` 直接给 `hub-main-agent`，窗口预算和压缩阈值与其他主 agent 相同，见[工作区](/zh/engine/workspace)。

精简角色以 `read_file` 和 `run_command` 为核心。超过定义预算时，其余可见工具通过 `load_tools` 取回。完整角色、子 agent 和中枢也各有核心集合，见 `agent/agent.go` 和 `prompt/tools.go`。

## 前缀缓存的稳定性

已加载的工具和尚可复用的记忆快照可以减少请求前缀变化。新输入会触发[按任务选取记忆](/zh/engine/memory#快照)，压缩也会改变前缀。缓存收益以提供方上报用量为准。

## 代码位置

- `prompt/window.go`、`prompt/compaction.go` 分别计算预算和划定摘要范围。
- `prompt/transcript.go`、`prompt/observation.go` 渲染历史与工具结果。
- `run/model.go` 选择记忆、调模型、写回回答与摘要。
