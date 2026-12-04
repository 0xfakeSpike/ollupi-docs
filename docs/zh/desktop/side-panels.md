# 侧边面板

侧边面板是会话右侧的一列：浏览器、工作区文件、环境（git 改动）、终端、计划与待办、上下文用量、会话权限。它和对话并排，占窗口右侧整列，标题栏与对话对齐。

## 面板跟着会话

同一时间只显示一个面板，但**每个会话记着自己的那一个**：在 A 里开着文件面板，切到 B 时 B 露出 B 自己的（没有就收着），切回 A 原来那个还在原位，连打开的文件一起。

`navigation` store 的 `panels` 是 `Record<string, PanelState>`，键是面板的归属：会话是会话 ID，草稿是 `DRAFT_BROWSER`（`shared/ipc.ts` 里的 `'draft'`）。

```ts
export type Panel =
  | 'browser' | 'files' | 'environment' | 'terminal'
  | 'tasks' | 'permissions' | 'context' | 'todos'

interface PanelState {
  panel?: Panel
  file?: { workspaceId: string; path: string; environmentId?: string }
}
```

- `panelScope` 按当前屏幕算归属：会话取会话 ID，草稿取 `DRAFT_BROWSER`，搜索、记忆、定时任务、能力、设置没有面板。`shownPanel`、`shownFile` 先算 scope 再取值，所以组件看不到别的会话开着什么。
- `openPanel` 打开，已经开着就不动；`togglePanel` 再点一次关闭。
- 关闭面板时 `file` 留着（注释写 "outlives the panel"），下次从时间线里点文件链接直接打开它；`panel` 和 `file` 都没有时这条记录整个删掉。
- 状态只在内存里：窗口重载、退出都不保留；`localStorage` 只存宽度。
- 草稿发出第一条消息时，`conversation.ts` 调 `handOverPanel(DRAFT_BROWSER, thread.id)` 把草稿的面板交给新会话；浏览器标签页同时由 `desktop.browser.handOver` 交过去。
- 会话归档或删除时，`threads.ts` 的 `changed` 调 `forgetPanel(threadId)`，同时 `desktop.browser.forget`：归档的会话回来时面板收着，它的标签页也不再占着窗口。

::: info 演进
以前 `panel` 是 store 上的一个全局值，切换会话时面板保持打开，像一块窗格；浏览器面板先改成跟着自己的会话（`desktop@9f5f61c`），其余面板在 `desktop@623026f` 也按会话分开记。
:::

`SidePanel` 是所有面板共用的框架，下表列出各面板的组件、默认宽度和出现的条件。

| 面板 | 组件 | 默认宽度 | 需要 |
|---|---|---|---|
| `browser` | `BrowserPanel` | `half`，50% | 总是可用，草稿页也有；跟着自己的会话 |
| `files` | `FilesPanel` | `wide`，448px | 项目 checkout 或环境的 scratch workspace |
| `environment` | `EnvironmentPanel` | `wide`，448px | 项目 checkout 或环境的 scratch workspace |
| `terminal` | `TerminalPanel` | `half`，50% | 项目 checkout 或环境的 scratch workspace；provider 不支持时打开失败 |
| `tasks` | `TasksPanel` | `normal`，320px | 会话 |
| `todos` | `TodosPanel` | `normal`，320px | Super Agent 的工作区 |
| `context` | `ContextPanel` | `normal`，320px | 会话 |
| `permissions` | `PermissionsPanel` | `normal`，320px | 会话，子 agent 会话没有；不占标题栏胶囊，从输入框的审批策略菜单进 |

草稿页总能打开浏览器；普通草稿即使显示“无工作区”，也已经解析为所选环境的 scratch workspace，所以文件、环境、终端仍能出现。**面板开关和当前文件按会话保存，资源则按工作区与环境一起解析**：`WorkspacePanel` 用 `${workspace.id}:${environmentId}` 做 React key，并把 `environmentId` 传给每个 gateway 调用。同一仓库在两个环境里是两份 checkout，不共享文件树、Git 改动或终端；只有同一用户、工作区和环境组合才会复用服务端终端。浏览器仍按会话 ID 分标签页，并由 Desktop 设备执行。

### 调整宽度

面板左边缘是一个 `role="separator"` 的手柄。宽度夹在 `MIN_WIDTH`（260）和父容器宽度减 `CONVERSATION_ROOM`（360）之间，CSS 的 `max-w-[calc(100%-22.5rem)]` 在窗口变窄时也守住这条线。

- **拖动**：用指针捕获，拖动时 `usePanelWidths.resizing` 为真。**方向键**一次移 `STEP`（24）：左键加宽，右键变窄。**双击**删掉记住的宽度，回到面板自己的默认值。
- **持久化**：每个面板的宽度分别存在 `localStorage` 的 `ollupi.panelWidths`，读取时丢掉小于 `MIN_WIDTH` 的值。
- 浏览器页面和 PDF 阅读器会抢指针：拖动时浏览器隐藏页面视图，PDF 的 `iframe` 加 `pointer-events-none`。主进程盖在面板上的内容从手柄右边开始（`CLEAR_OF_EDGE`，`ml-1.5`）。

屏幕根（`@container/screen`）不到 768px 时，面板不再并排，改为从右边盖在对话上：绝对定位、左边 22px 圆角（`rounded-l-3xl`）、`shadow-lg`，最宽 `calc(100%-3rem)`，总给对话留出看得到的部分。

## 文件

切回历史会话时，文件、Git 和终端面板收起。再次打开文件面板会回到上次选中的文件。文件面板只读浏览当前工作区在当前环境里的 checkout。渲染进程不碰本机路径：`domains/files.ts` 通过 `workspace/listFiles` 和 `workspace/readFile` RPC 访问 Ollupi，全部调用都带 `workspaceId` 和 `environmentId`。引擎的 `place.path` 让 Sandbox canonicalize 相对路径并确认仍在工作区根内，所以符号链接也不能把读取带出 checkout。列表文件夹在前并自然排序，隐藏 `.git` 和 `.DS_Store`；断开的符号链接不列出，目录在展开时才读。

预览分四类：PDF 和图片（`.png`、`.jpg`、`.jpeg`、`.gif`、`.webp`、`.svg`）最多 50 MB，超过就当二进制；文本取前 256 KB，前 8000 字节有 NUL 就当二进制，超长时显示截断提示；其余只显示大小。`workspace/readFile` 只返回类型、大小和文本开头，图片和 PDF 的完整字节从 gateway 的受认证 HTTP `workspaceFile` 路由读取，查询参数带 `environmentId`，所以 Desktop 连接远端 Ollupi 时也不会误读本机或另一个 checkout。

PDF 字节转成 blob URL 放进 `iframe`，使用 Chromium 阅读器；图片用 object URL。Markdown（`.md`、`.markdown`、`.mdx`）默认渲染，相对图片也走同一 `workspaceFile` 路由；CSV/TSV 在表格和源码之间切换，其他文本走 `CodeBlock`。打开的文件存在所属会话的 `panels[scope].file`，其中也记录 `environmentId`；时间线里的路径只在文件面板打开，不交给 Desktop 本机默认应用。刷新按钮重新读取全部已展开目录和当前文件。

## 环境

面板名是「环境」（`environment`），因为它不只列改动，还回答“在哪跑”：`Where` 展开后显示会话的环境与 provider、这一环境解析出的 checkout 文件夹，以及分支或 detached commit。仓库工作区换一个环境就会读取那一环境的另一份 checkout；scratch workspace 也有面板，但目录不是 Git 仓库时只显示没有版本记录。

所有读写都经过 gateway 的 `workspace/changes`、`workspace/diff`、`workspace/stage`、`workspace/unstage`、`workspace/discard` 和 `workspace/commit`，参数都包含工作区与环境。引擎再通过该环境的 Sandbox provider 运行 `git`，而不是 Desktop 主进程在本机跑：provider 能升级时用 full access，让人的 Git identity、签名和 hooks 按环境主机配置工作；不支持时仍受 provider 能力限制。命令显式设置 `GIT_OPTIONAL_LOCKS=0` 和 `core.quotePath=off`，不依赖登录 shell。

改动是当前 checkout 相对 `HEAD` 的全部内容；没有提交时对比空树，重命名按删除加新增显示。读取用 porcelain status 和 numstat；一轮开始或结束、每次 Git 操作和手动刷新都会重读，diff 最多 512 KB。路径必须是工作区内的相对路径，并以 literal pathspec 传给 Git。

操作仍是暂存、取消暂存、丢弃和提交。丢弃前先确认；未跟踪或只有索引中的新文件通过 provider 的 `Trash` 移到环境主机的废纸篓/回收位置，provider 不支持时会报错，而不是偷偷在 Desktop 本机处理。提交使用环境主机上配置的 Git 身份，hooks 照常运行。

## 终端

用户自己的 shell，和 agent 工具分开：不走 agent 审批策略，但必须由当前环境的 Sandbox provider 提供终端能力。它可能运行在远端 Mac 或云环境，不是 Electron 主进程里的本机 `node-pty`。

`TerminalPanel` 先调用 `terminal/open { workspaceId, environmentId, cols, rows }`；Ollupi 按 `(user, workspace, environment)` 找到已有 shell，或让对应 `Box.Terminal` 在解析后的 checkout/scratch 根目录启动登录 shell。随后渲染进程连接受认证的 `/terminals/{terminal}` WebSocket：服务端先发最近 256 KB，再流式转发输出；键盘输入和 resize 反向发送。掉线会按 0.5、1、2、5 秒退避重连，重新 attach 后重放服务端 scrollback。

关闭面板或 Desktop 窗口只会 detach，部署里的 shell 继续运行；同一用户、工作区和环境的其他会话会 attach 到同一个终端。重启按钮调用 `terminal/close` 后重新打开。shell 自己退出、工作区归档、环境删除或 Ollupi 部署停止时，服务端结束它。

渲染进程仍用 `xterm.js`，字号 12，`scrollback` 5000，颜色从 token 读。`macOptionClickForcesSelection` 打开：vim、less 或 TUI 会接管鼠标时，按住 Option 拖动仍能选中文字。配色变化会重建前端终端，再由服务端保留的输出恢复画面。

## 任务

显示 agent 当前的计划和进度。ollupi 不单独存计划，每次 `update_plan` 调用替换整份计划，所以 `currentPlan` 从后往前找最后一个完成的 `update_plan`；被拒绝或无效的调用不算，它们没有改变任何东西。

顶部写"已完成 n/m"和更新时间。步骤用形状和字重区分状态，不用颜色；画成列表（`PlanSteps`），不是 Markdown 原文。计划可能在还没加载的早期消息里，这时 `hasMore` 决定空状态的文案。

## 待办

只在 Super Agent 的工作区有：它没有项目文件，列的是分给各个会话的事。标题栏里它是第一个胶囊。

数据来自 `todo/list`（`LIMIT` = 2000；返回的 `more` 为真时面板说"待办比这里列出的更多"），之后跟着 `todo/changed`，哪条变了换哪行。读不出来时显示原因（`loadFailed`），不伪装成空列表。

**排序**：**进行中**（`handed`，或 `open` 但已经有会话）在前，**未分派**（`open` 且没有会话）在后，两组各带条数，空组不画。`todo/list` 也是这个顺序：没结束的按 id，已结束的按结束时间倒序。

每行两行：第一行复选框和标题（最多两行），第二行是项目区域色的标签、备注、结果、那个会话的状态胶囊和打开会话的按钮；指针停上去或聚焦时，右侧浮出完成、放弃、指派三个动作（指派是一个 `Picker`，选"不分派"就回到未分派）。

勾选完成或放弃调 `todo/update` 改 `status`，再点一次恢复；指派只改 `threadId`，不改状态。结束的待办落在下面的**归档**里，按月分胶囊（`endedAt`，没有时用 `updatedAt` 的前 7 位），月份新的在前，点开才列。协议见 [待办](/zh/integrate/protocol/todos)。

::: info 演进
待办在 `desktop@8e32b1e` 之前不分组：被指派的和没人认领的混在一起按 id 排，现在是进行中在前、两组带计数。
:::

## 上下文

显示这个会话的模型调用用掉了多少上下文。数据来自引擎记录在条目上的 `ContextStats`：每次模型调用的统计只放在这次调用的一个条目上（依次是回答、思考、第一个工具调用），失败的调用放在错误条目上，压缩放在 `contextCompaction` 上；`modelCalls` 按顺序收集它们。

`contextUse` 取最近一次调用（不含压缩）的组成。引擎按文本估算每一部分，再用 API 报告的输入 token 校准总数；面板把系统提示词、工具定义、记忆都乘上 `(calibratedTokens || estimatedTokens) / estimatedTokens`，和引擎判断是否压缩时一致。总量（`calibratedTokens`，没有时用 `estimatedTokens`）减去这三部分就是消息。

| 块 | 内容 |
|---|---|
| 最近提示词 | 占输入预算的百分比；分段条，顺序是系统提示词、工具定义、记忆、消息；自动压缩点的刻度；每部分的 token 数和占比 |
| 最近调用 | API 报告的用量：缓存输入、写入缓存、未缓存输入、输出 |
| 模型调用 | 每次调用的时间、模型、token 数和占比，失败与压缩另外着色 |

分段的颜色固定跟部分走：系统提示词 `chart-2`、工具定义 `chart-3`、记忆 `chart-4`、消息 `chart-1`；占比低于 5%（`COLOURED_SHARE`）的部分细得看不见，改用灰色。

记忆一行可以展开，列出这次提示词带的记忆快照，分全局和当前范围。`promptMemory` 从这次调用之前最后一个完成的 `memoryContext` 条目里找内容；快照在没加载的历史里时只显示数量。

## 会话权限

编辑会话这一层的审批策略和规则。权限分 agent 默认、工作区、会话三层，策略取最具体的那层，规则累加，下层去不掉上层的 deny（机制见 [权限](/zh/engine/permissions)）。`PermissionEditor` 同时用于工作区设置和这个面板：策略选"继承"时字段不写，保存调用 `thread/updatePermissions`，结果由 `thread/changed` 带回来。进行中的轮次从下一批调用起使用新规则，子 agent 会话没有这个面板。

## 浏览器

单独成页，见 [内置浏览器](/zh/desktop/browser)。

## 代码位置

| 位置 | 职责 |
|---|---|
| ollupi-desktop `apps/desktop/src/renderer/src/domains/navigation.ts` | 屏幕、面板归属、打开与关闭 |
| ollupi-desktop `apps/desktop/src/renderer/src/views/conversation/` | `SidePanel.tsx` 面板框架与宽度；`WorkspacePanels.tsx` 工作区面板的挑选；`FilesPanel.tsx` 文件树与预览；`EnvironmentPanel.tsx` 环境；`TerminalPanel.tsx` 终端；`TasksPanel.tsx`／`PlanSteps.tsx` 计划；`TodosPanel.tsx` 待办；`ContextPanel.tsx` 上下文；`PermissionsPanel.tsx` 会话权限 |
| ollupi-desktop `apps/desktop/src/renderer/src/domains/files.ts`、`changes.ts` | 带环境的文件 RPC、`workspaceFile` HTTP 读取与 Git 动作 |
| ollupi-desktop `apps/desktop/src/renderer/src/domains/todos.ts` | 待办 store、`todo/list` 与 `todo/changed` |
| ollupi-desktop `apps/desktop/src/renderer/src/views/settings/PermissionEditor.tsx` | 权限编辑器 |
| Ollupi `app/files.go`、`changes.go`、`terminals.go` | 在所选环境的 Sandbox 中读文件、运行 Git、管理服务端终端 |
| Ollupi `gateway/workspacefiles.go`、`terminals.go` | 文件与 Git RPC、完整文件 HTTP 路由、终端 RPC 与 WebSocket |
| ollupi-desktop `packages/core/src/context.ts`、`calls.ts` | 上下文计算；`currentPlan` |
