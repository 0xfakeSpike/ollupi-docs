# 沙箱

沙箱决定模型的命令和文件操作能碰到什么。工具通过 `sandbox.Box` 调用环境；Ollupi 管理提供者和状态，独立的 Mac runner 执行 macOS Seatbelt，Cloudflare provider 调用 bridge。审批决定是否放行，沙箱约束放行后能做什么，见[审批与权限](/zh/engine/permissions)。

## 为什么这样设计

- **工具只经 `Box` 碰机器。** 命令、文件、附件、stdio MCP 服务器都走这个接口，本机与云沙箱是它的两种实现，见[设计决策 1](/zh/reference/decisions#_1-池化-runtime)。
- **本机和云沙箱是同一种提供者。** 引擎只认 `Provider`：建沙箱、找回沙箱、删沙箱都由提供者做，引擎记下它留的状态。接一家云沙箱就是写一个提供者，不用改工具，宿主也不用自己记"哪个环境对应哪台机器"。
- **用 Seatbelt。** 虚拟机隔离更强，但里面是 Linux，用不了 macOS 工具链；基础规则取自 OpenAI Codex，代理、拒绝日志和保护名参照 Anthropic 的 sandbox-runtime，见[设计决策 20](/zh/reference/decisions#_20-seatbelt-沙箱)。
- **挡住之后会被别的程序执行的文件。** 逃逸多是写钩子配置、git config 这类文件，不是攻破沙箱，所以保护名在可写目录的任意层级都不可写；`.git` 例外，否则 `git init`、`git clone` 在沙箱里必然失败。

## Box 接口

| 方法 | 作用 |
| --- | --- |
| `Run`、`Start` | 运行到结束；`Start` 跑 stdio MCP 服务器，直到 `ctx` 结束或 `Process` 关闭 |
| `Stat`、`ReadDir`、`Open`、`WriteFile`、`Move`、`Canonical`、`Directory`、`Executable`、`Same` | 按 Box 自己的路径读写、搬动、规范化与解析程序；整文件读取走 `sandbox.ReadFile(ctx, box, path, limit)` |
| `Enforced`、`CanEscalate`、`Summary`、`Roots`、`Fingerprint` | 命令是否受限、能否给全权、写进系统提示词的规则、命令目录、规则指纹 |
| `Check`、`CheckRead`、`CheckWrite`、`Transport` | 工具自己读写要过的规则（不经 Seatbelt）；替用户发请求，见[本机请求走系统代理](#本机请求走系统代理) |

工具通过 `sandbox.Boxes` 按用户和会话环境获取 Box。单独使用工具时，`sandbox.Fixed(box)` 可给它一个固定 Box。

## 提供者与执行环境

`sandbox.Provider` 是部署提供的一种沙箱：

| 方法 | 作用 |
| --- | --- |
| `Name()` | 这种沙箱叫什么。用户的第一个环境就用这个名字 |
| `Check(config)` | 用户新建环境时给的设置（比如模板、地区）这个提供者能不能用；空表示提供者的默认 |
| `Open(ctx, env)` | 给出这个环境的 Box：环境还没有沙箱时建一个，已经有了就接回去。Box 由调用方关闭 |
| `Remove(ctx, env)` | 环境删掉之后清掉它的沙箱；沙箱已经不在了不算错 |

`sandbox.Env` 是提供者看到的一个环境：`User`、`ID`；`Config`，`Check` 认可过的设置；`State`，提供者上次留下的状态，比如云沙箱的 ID，沙箱还没建过时为 nil；`Keep`，在交出 Box 之前把新状态记下来，进程重启后 `Open` 凭它找回同一个沙箱。

**macOS 由独立 runner 提供。** `ollupi-sandbox-macos` 是单独的 Go
进程，不编进 Ollupi。它必须在 macOS 上由非 root 账号运行，所有 HTTP
和 WebSocket 路径都要求同一个 Bearer token；token 是 32 个随机字节的
64 位小写十六进制字符串。它有两套契约：

| 驱动 | runner 配置 | 能力 |
| --- | --- | --- |
| `mac-workspace` | `manageWorkspaces: true` | 每个 `<用户>/<环境>` 一个目录，支持文件、命令、流式进程、GitHub 检出及可选终端 |
| `mac-jobs` | `jobs` | 只读工作区文件和 runner 本地预先写好的作业名；调用方不能传 argv 或环境变量 |

工作区模式把环境放在
`<workspace>/<用户>/<环境>`，项目检出放在其
`repositories/<owner>/<repo>`。普通命令不联网；专用检出操作只接受
GitHub HTTPS 或 SSH URL，并使用 runner 账号的非交互 Git 凭据。
`allowTerminal` 开登录 shell；`allowHostAccess` 才允许受管请求碰获准的
宿主路径并申请全权。两项默认都关，`denyRead` 在终端和全权命令中仍然
生效。

runner 默认监听 `127.0.0.1:59191`。监听非回环地址时必须自己配置 TLS；
证书 SAN 要匹配 Ollupi 使用的主机名，Ollupi 所在宿主或容器要信任签发
CA。引擎只允许 `127.0.0.1`、`::1` 使用明文 HTTP，其他地址必须是 HTTPS，
也不跟随重定向。LAN runner 仍要用防火墙只放行 Ollupi 宿主，不能直接
暴露到公网。

Desktop 启动的是两个独立回环进程：Ollupi 与 Mac runner。它只对这个
受信本机组合打开 workspace、终端和 host access，把 Ollupi 数据目录放入
`denyRead`，并以一次性的 endpoint 交给引擎，见
[本机 Ollupi 与 Mac Sandbox](/zh/desktop/sidecar)。

**Cloudflare provider 每个环境一个远端沙箱。** 第一次 `Open` 经 bridge
创建沙箱，把返回 ID 通过 `Env.Keep` 写进环境状态；进程重启后用同一个
ID 接回。bridge 已经没有这个沙箱时会新建并更新 ID；删除环境时
`Remove` 删除远端沙箱。默认根目录是 `/workspace`，保存的 `root_path` 或
独立服务的 `--cloudflare-root` 可选择 `/workspace` 下的子目录。命令、
文件、流式进程和 PTY 都经 bridge，真正的隔离边界在远端沙箱而非 Ollupi
进程。

**环境由 `environment.Boxes` 打开。** 宿主把提供者按 ID 放进 `host.Config.Sandboxes`，用 `host.Config.Sandbox` 指定每个用户的第一个环境是哪个提供者的沙箱；一个提供者都没有，或 `Sandbox` 不在其中时，`host.New` 失败。

- 每个用户建出来时就带一个第一个环境（`EnsureUser`、`CreateUser` 在同一个事务里建），名字是那个提供者的 `Name()`。它删不掉，没有指定环境的地方都用它。
- 环境在库里只是一行（提供者 ID、设置、状态），沙箱第一次用到时才建：`In(ctx, user, environment)` 调提供者的 `Open`，之后同一个环境里的所有会话和工具共用这个 Box；`environment` 为空时是用户的第一个环境。
- 同一个环境的并发打开只做一次。打开在锁外进行，一个启动慢的云沙箱不挡别的环境；打开失败不缓存，下次用到时重试。
- 提供者经 `Keep` 交来的状态写进库（`environments.state`），客户端看不到它。
- 环境删除后，`environment.Boxes` 关掉它的 Box，再调提供者的 `Remove`；宿主停下（`h.Close`）时关掉所有打开的 Box。

**哪样东西用哪个环境。**

| 用途 | 用谁的 Box |
| --- | --- |
| `run_command`、`claude`、`read_file`、`glob`、`grep`、`edit_file`、`write_file` | 会话的环境 |
| `web_fetch` | 会话的环境，请求经它的 `Transport()` 发出 |
| `activate_skill` 放技能的文件 | 会话的环境，放在环境文件夹（`Roots()[0]`）下的 `.ollupi/skills/<名字>` |
| 系统提示词的 `# ENVIRONMENT` | 会话的环境，见[系统提示词](/zh/engine/context#系统提示词) |
| `workspace/add` 导入旧目录、`workspace/move` | 参数选择或旧目录保存的环境；纯 GitHub 仓库登记不打开 Box |
| 用户的 MCP 服务器 | 用户的第一个环境；stdio 服务器在能给全权的 Box 里以全权运行 |
| 设备本地附件 | 客户端先经认证的 `POST /uploads` 上传到 Ollupi 附件存储，不从执行环境按路径读取 |
| `workspaceFile` 输入 | 会话记录的工作区与环境；GitHub 项目从该环境自己的 checkout 读取 |

会话在哪个环境里由应用层定，并始终保存工作区和环境：省略工作区时使用所选环境的 scratch 工作区；GitHub repository project 可选择任意属于同一用户的环境并在其中检出；scratch、hub 和未链接仓库的旧固定目录 project 只能使用其保存的环境。省略环境时先用工作区保存的导入环境，没有时用用户的第一个环境，见[工作区](/zh/engine/workspace#一个工作区是什么)。

## 独立服务怎样选择提供者

`ollupi serve` 与 Desktop 共用
`<Ollupi home>/data/deployment.sqlite`。其中 `sandbox_endpoints` 表保存
驱动、URL、token 和可选根目录。token 在库中是明文，所以文件必须是
权限 `0600` 的普通文件，数据目录应保持 `0700`；不要把这份库当普通
配置发布。

Mac endpoint 的优先级是：

1. 同时传 `OLLUPI_MAC_SANDBOX_URL` 和 `OLLUPI_MAC_SANDBOX_TOKEN` 时使用
   这次显式配置；`OLLUPI_MAC_SANDBOX_MODE=workspace` 选择
   `mac-workspace`，不写则是 `mac-jobs`。
2. 显式配置通过格式校验后默认覆盖库里的 `mac` 行；
   `OLLUPI_MAC_SANDBOX_EPHEMERAL=1` 让它只对本进程有效，Desktop 本机
   runner 就用这个模式。
3. URL 没有设置时整行读取已保存的 `mac` endpoint；只写 token 或 mode
   不会局部覆盖保存值。

Cloudflare 从保存的 `cloudflare` 行加载；独立 `ollupi serve` 不再读取旧的
`SANDBOX_API_URL`、`SANDBOX_API_KEY`。嵌入 Ollupi 的应用仍可从自己的配置
源构造 `cloudflare.Provider`。同时提供 Mac 与 Cloudflare 时必须传
`--default-sandbox mac` 或 `--default-sandbox cloudflare`；只有一个提供者
时自动选择。容器部署见[多用户与分片部署](/zh/integrate/deploy)。

::: info 演进
以前宿主填 `host.Config.Boxes`（`func(user) (Box, error)`），每个用户一个 Box；命令和文件工具由宿主自己用 `workspace.New` 建，配 `Box`、`BoxFor` 或 `BoxIn` 决定在哪个 Box 里跑；环境在库里只是一行名字和种类（`local` 或 `machine`），哪个环境对应哪台机器由宿主自己记。同一件事要在两处配，云环境也只能登记、接不上。现在宿主只给提供者，环境的沙箱由引擎建、记、关，命令和文件工具由 `host.New` 自己装。
:::

## 三种模式

`Config.Mode` 默认 `workspace-write`。

| 模式 | 读 | 写 | 命令 |
| --- | --- | --- | --- |
| `read-only` | 全部，禁读路径除外 | 只有 `/dev/null` | Seatbelt |
| `workspace-write` | 同上 | 命令目录、`ExtraWritable`、临时目录，保护路径除外 | Seatbelt |
| `full-access` | 全部 | 全部 | 直接运行 |

非 macOS 上 `read-only`、`workspace-write` 报错，提示改用 `full-access`；找不到 `/usr/bin/sandbox-exec` 也报错。`full-access` 下没有可解除的普通工作区和网络限制，`Enforced` 与 `CanEscalate` 都为假；但宿主显式传入的 `Config.DenyRead` 在 macOS 上仍用一份最小 Seatbelt profile 隐藏，Desktop 借此保护 Ollupi 数据目录。Seatbelt 模式下 `/`、主目录、`~/Library` 及包含它们的目录都不能作命令目录（`validateRoot`）。

`seatbeltProfile` 每次现拼规则，经 `sandbox-exec -p` 传入：基础放开之后依次是读、写、网络，最后是拒绝段。

## 路径规则

路径在 `New` 时规范化（展开 `~`、绝对路径、解析已存在部分的符号链接）。macOS 和 Windows 上读写检查不区分大小写。

### 禁读路径

`defaultDenyRead` 内置在主目录下，再加 `Config.DenyRead`；禁读路径也不可写。名单覆盖云凭据（`.aws`、`.kube`、`.config/gcloud`、`.netrc`）、代码托管与 AI 工具凭据（`.ssh`、`.git-credentials`、`.config/gh`、`.codex/auth.json`、`.claude/.credentials.json`）、包管理器凭据（`.npmrc`、`.pypirc`、`.cargo/credentials`、`.m2/settings.xml`）、数据库与命令历史（`.pgpass`、`.my.cnf`）、`Library` 下的钥匙串、Cookie 与浏览器数据；完整名单见 `ollupi-sandbox-macos/sandbox/policy.go`。内置名单约束受限命令；宿主显式追加的 `Config.DenyRead` 也约束终端与全权命令。引擎自己的库不在默认名单里，Desktop 写入的是 `<home>/data`。

### 保护名

保护名对每个可写目录的任意层级生效，是其他程序之后会自动运行的配置：编辑器与容器（`.vscode`、`.idea`、`.devcontainer`）、shell 环境（`.envrc`、`.mise`、`mise.toml`、`.bashrc`、`.zshrc`、`.profile`）、git 钩子类（`.husky`、`.githooks`、`.pre-commit-config.yaml`、`lefthook.yml`、`.gitconfig`、`.gitmodules`），以及 agent 的文件（`AGENTS.md`、`.agents`、`.codex`、`.claude`、`CLAUDE.md`、`.cursor`、`.mcp.json`）。宿主追加的 `Config.ProtectedNames` 只能含字母、数字、`.`、`-`、`_`。Seatbelt 下 `node_modules`、`vendor`、`Pods` 里的保护名例外，文件工具的 `CheckWrite` 没有这个例外。

`.git` 不在名单里，`.git/config` 和 `.git/hooks` 都可写；写进去的钩子会在用户之后运行 git 时执行，不受沙箱限制。

### 其他写入规则

| `Config` 字段 | 默认 | 作用 |
| --- | --- | --- |
| `ReadOnly` | 空 | 只读路径 |
| `ExtraWritable` | `~/.npm/_cacache`、`~/.npm/_logs`、`~/Library/Caches/go-build` | 额外可写，配置的追加在默认之后 |
| `UnixSockets` | 空 | 允许的 Unix socket，网络打开时生效 |
| `MaxOutputBytes` | 1 MiB | stdout、stderr 各自的上限 |

临时目录是 `/private/tmp` 和 `os.TempDir()`，只对命令可写。`CheckWrite` 只认这次调用的命令目录：`read-only` 一律拒绝，其他模式要求在其中，Seatbelt 下还要不在禁读、只读路径里、路径上没有保护名。`full-access` 下读取仍过 `CheckRead`，写入只要求在命令目录内。

文件工具和附件读取不经 Seatbelt：Unix 上 `Open` 逐级打开目录、不跟随符号链接、只打开普通文件，路径上有链接时先解析再打开，再对实际路径做 `CheckRead`，FIFO 立刻拒绝；`WriteFile` 写到同目录临时文件再改名替换，拒绝把链接放在目录位置。

## 环境变量

受限的命令（Seatbelt 下、没有全权）用白名单（`environ`）：只取 `PATH`、`HOME`、`USER`、`LOGNAME`、`SHELL`、`TMPDIR`、`TERM`、`LANG`、`TZ`、`LC_*` 和 `Config.EnvPassthrough`，再叠调用参数里的 `env`；后端进程的其他变量不传。

有完全访问的命令拿到后端进程的环境变量，只去掉名字以 `Config.HideEnv` 里某个前缀开头的（`fullEnviron`），再叠 `env`，和用户自己的程序拿到的一样。这包括 `full-access` 模式下的每条命令、批准了全权的命令，以及以全权启动的 MCP 服务器。后端的环境里有密钥时，把它们的前缀写进 `HideEnv`，桌面端写的是 `OLLUPI_`。

每条命令带 `<EnvMarker>_RUN_ID`（没设 `EnvMarker` 时是 `SANDBOX_RUN_ID`）用于[进程清理](#进程清理)。设了 `EnvMarker` 时，Seatbelt 下的命令还带 `<EnvMarker>=seatbelt`，不联网时再带 `<EnvMarker>_NETWORK_DISABLED=1`。

## 网络

| 情况 | 条件 | 规则 |
| --- | --- | --- |
| 关闭 | `Network: false`（默认） | 没有网络规则，`(deny default)` 生效 |
| 全开 | `Network: true`，没有 `Domains.Allowed` | 放开出入站，再关 Unix socket，只留 mDNSResponder 和 `UnixSockets` |
| 代理 | `Network: true`，有 `Domains.Allowed` | 只允许连本地代理的端口和 `UnixSockets` |

打开网络都加 `seatbelt_network.sbpl`（DNS、证书校验）和 `com.apple.TrustEvaluationAgent`。`Domains.Denied` 必须和 `Domains.Allowed` 一起用，否则 `New` 报 `denied_domains needs allowed_domains`。

### 网络代理

每条命令有自己的代理，监听回环地址的随机端口，按第一个字节分流：`0x05` 走 SOCKS5（`go-socks5`，只开 CONNECT），其他走 HTTP（`CONNECT` 建隧道，默认 443；绝对 `http://` 请求经 `httputil.ReverseProxy` 转发，默认 80），其余回 502。地址写进 `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`（`socks5h`）、`GRPC_PROXY`（含小写）、`NODE_USE_ENV_PROXY`、`JAVA_TOOL_OPTIONS`，并清空 `NO_PROXY`；不读这些变量的程序连不上网。

### 域名放行

条目是主机名、`*.域名`、`*` 或 IP（可带 `:端口`），不接受协议、路径与空白，写错 `New` 报错；`*.github.com` 不含 `github.com` 本身。`Denied` 先于 `Allowed`：不在名单里的连接 HTTP 回 403、SOCKS 回 `0x02`，其他失败回 502、`0x05`。被拦的连接记成 `network: blocked <目标> (<原因>)`，去重后最多 20 条，并进[拒绝原因报告](#拒绝原因报告)。`proxy.dial` 连接时解析并跳过 `sensitiveAddr` 命中的地址：回环与未指定、私有与 `100.64/10` 共享、链路本地与组播；主机被条目原样写出时例外（配 `localhost` 能连本机，配 `*` 不能）。

### 本机请求走系统代理

`Box.Transport()` 给替用户发请求的地方用，比如 HTTP MCP 服务器和 `web_fetch`。本机 `Sandbox.Transport()` 返回 `machineTransport`（`pkg/sandbox/system_proxy.go`）：克隆 `http.DefaultTransport`，`Proxy` 换成 `systemProxy`——先看 `HTTP_PROXY`、`HTTPS_PROXY`，没有就用 `ieproxy` 读系统代理。请求因此走用户的网络，也不受 `Domains` 约束。

`web_fetch` 另用 `sandbox.CheckPublic(ctx, host)` 拦回环、私有、链路本地地址，报 `web: fetch ...; use run_command to reach it`。云沙箱的 `Transport()` 是 `PublicTransport()`：拨号与 TLS 各 10 秒、`Proxy` 为空，`dialPublic` 只连公网地址，请求从引擎进程发出。

## 进程清理

`runProcess` 用 `Setpgid` 把命令放进自己的进程组并带上运行标记，超时、取消和正常结束都调 `killRun` 给进程组发 `SIGKILL`。macOS 上 `killTagged` 再按 `kern.proc.uid`、`kern.procargs2` 找带标记的进程，加上进程组成员沿父子关系扩展，先 `SIGSTOP` 再 `SIGKILL`，最多 200 轮；其他平台只杀进程组。退出码被信号杀死时是 `128 + 信号值`；超时返回 "timed out after ... and was killed" 加各自最后 2000 字节；输出用 `cappedBuffer` 保留头尾，中断处写 `[… N bytes omitted …]` 并标 `Truncated`。

## 拒绝原因报告

`New` 时（macOS、非 `full-access`）启动常驻 `log stream`，过滤一个随机后缀；每次运行的规则带标记 `OSBX<16 位十六进制>_<后缀>`，带标记的 `Sandbox: 进程(pid) deny(n) 操作 目标` 日志归到那次运行。只保留 `file-*`、`network-*`、`process-exec*`，去掉 mDNSResponder 噪音，去重后最多 20 条；`/dev/dtracehelper`、`/dev/tty` 是 `harmlessDenials`，只丢那一行，不清空真实拒绝。

命令失败时最多等 500 毫秒，成功的命令不报告；代理拦下的连接也算，结果在 `run_command` 输出里是 `sandbox_denials`。`log stream` 起不来不影响运行，全权运行没有这份报告。

## 全权

全权（full access）让一条命令在同一个 Box 里解除普通工作区与网络限制。本机通常不加 Seatbelt；配置了显式 `DenyRead` 时仍用最小 profile 隐藏这些路径。模型在 `run_command` 里传 `sandbox_permissions: "require_escalated"`（默认 `use_default`）和一句 `justification`。这两个参数总在 schema 里，能不能用写在系统提示词的 `# ENVIRONMENT` 里：Box 能给全权时，它要求只在命令因沙箱的限制失败时才申请；不能时，它让模型不要传这个参数。

| 情况 | 结果 |
| --- | --- |
| `Enforced` 为假 | `workspace: this sandbox puts no limits on commands, so they already have full access; omit sandbox_permissions` |
| `CanEscalate` 为假 | `workspace: this sandbox cannot give a command full access; omit sandbox_permissions` |
| 没有 `justification` | `workspace: sandbox_permissions %q needs a justification for the user` |

`claude` 不带这两个参数：在既受限又能给全权的 Box 上总是申请全权，理由是 `Claude Code needs the network and its own settings in your home folder`。

通过后 `Prepared.Escalated` 为真、`Sandboxed` 为假，再进入权限判定：allow 规则不算数，`on-request`、`untrusted` 下一律问；escalate 规则命中或 `never` 档下直接以全权运行。`acceptForSession` 只覆盖同样申请全权的调用，选"总是允许"写入 escalate 规则，判定细节见[审批与权限](/zh/engine/permissions#全权)。

批准后（`never` 下不经批准）`Command.FullAccess` 为真，不用普通 Seatbelt 规则、不起代理，环境变量按[有完全访问的命令](#环境变量)给；显式 `DenyRead` 仍可让 Mac runner 使用最小 profile。结果带 `sandbox: "escalated: ran with full access, without the sandbox's limits"`。通用 `Remote` 默认拒绝 `FullAccess`；Cloudflare Box 在远端沙箱边界内实现了自己的全权行为，固定作业的 Mac driver 不能执行任意全权命令。

::: info 演进
以前 Box 不能给全权时，`run_command` 的 schema 里没有 `sandbox_permissions` 和 `justification`，怎样申请全权写在工具描述里；全权运行的命令也只拿到白名单里的环境变量。现在工具的定义对所有会话都一样，随环境变化的说明挪进系统提示词的 `# ENVIRONMENT`；全权的命令拿到后端的环境，用 `HideEnv` 去掉密钥。
:::

## 云沙箱接入点

写一个 `Provider`：`Open` 建出或找回这个环境的机器，用 `Keep` 记下机器的 ID，再把机器包成 Box 交出去；`Remove` 删掉机器。机器实现 `Machine`（`Run`、`Start`、`Stat`、`ReadDir`、`Open`、`WriteFile`、`Close`），用 `sandbox.Remote(m, roots, summary)` 包成 `Box`：`roots` 的第一个是环境文件夹，`summary` 写进系统提示词。机器的网络规则由提供者负责，`Close` 只断开连接。一台机器只放一个环境的东西，所以 `Enforced` 为真、`CanEscalate` 为假，`Check`、`CheckRead` 总是通过，`CheckWrite` 只要求命令目录内，`Move` 在机器里运行 `mv -f`。完整的例子见[扩展点](/zh/integrate/extend#云沙箱)。

## 边界与已知问题

- **只有 macOS。** 非 macOS 只能用 `full-access`，这时 `on-request` 下每条命令都要问。
- **提供者能力不相同。** Cloudflare provider 支持远端命令、文件、流式进程和 PTY，并以远端沙箱为隔离边界；Mac workspace provider 的能力由 runner 的 `allowTerminal`、`allowHostAccess` 决定；Mac jobs driver 只开放预配置作业和只读文件。客户端应以 `Box` 报告的能力为准。
- **读取几乎不设限，`.git/hooks` 可写。** Seatbelt 是 `(allow file-read*)` 加禁读路径，不在名单里的文件命令都能读，而且不问用户；写进钩子的代码会在用户之后运行 git 时执行，不受沙箱限制。
- **`never` 档下全权不问，只有 deny 规则拦得住。**
- **MCP 服务器以全权运行。** 用户的 stdio 服务器在第一个环境里启动，Box 能给全权时就以全权运行，不用普通工作区与网络规则，只少了 `HideEnv` 去掉的变量；Mac runner 显式配置的 `DenyRead` 仍可由最小 Seatbelt profile 保留，见[权限与沙箱](/zh/engine/skills-mcp#权限与沙箱)。
- **删环境不删本机的文件夹。** `Local.Remove` 什么都不做，文件夹和里面的文件留在 `Dir/<用户>/<环境 ID>`。
- **`web_fetch` 只看主机地址。** 走会话环境的 `Transport()`，不读 `Domains`，也不受域名名单约束。

## 代码位置

| 仓库 | 路径 | 职责 |
| --- | --- | --- |
| ollupi | `pkg/sandbox/contract.go`、`remote.go` | `Box`、`Machine`、`Remote`、`ReadFile` |
| ollupi | `pkg/sandbox/contract.go`、`sandbox/macrunner/`、`sandbox/cloudflare/` | 提供者契约和两个外部 runner 客户端 |
| ollupi | `environment/environment.go` | `environment.Boxes`：按环境打开、共用、关闭 Box，记提供者的状态 |
| ollupi | `sandbox/endpoints/`、`cmd/ollupi/sandboxes.go` | `deployment.sqlite`、旧配置迁移、endpoint 优先级与默认提供者选择 |
| ollupi-sandbox-macos | `main.go`、`workspace.go` | Bearer 鉴权、TLS 监听、固定作业与受管工作区协议 |
| ollupi-sandbox-macos | `sandbox/policy.go`、`paths.go`、`seatbelt.go` 与三个 `.sbpl` | macOS 执行策略、路径规范化和 Seatbelt 规则 |
| ollupi-sandbox-macos | `sandbox/proxy.go`、`domains.go`、`system_proxy.go` | macOS 代理、域名规则和系统代理 |
| ollupi-sandbox-macos | `sandbox/denials.go`、`process*.go`、`files_*.go`、`env.go` | 拒绝原因、运行与清理、文件操作和环境变量 |
| ollupi | `tool/builtin/workspace/config.go`、`tool.go`、`dirs.go`、`execution.go`、`claude.go`、`environment.go` | 超时与黑名单、按会话的环境取 Box、冻结命令、全权校验与执行、`claude` 的全权条件、`# ENVIRONMENT` 的文字 |
| ollupi | `tool/builtin/web/web.go` | `web_fetch` 用会话环境的 Box、`CheckPublic`、30 秒超时、10 MiB 上限 |
