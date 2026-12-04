# 设备与客户端工具

网关连接可以声明自己来自用户的哪台设备，以及这台设备能运行哪些工具。桌面端的浏览器工具就走这套机制：引擎负责记录、调度和权限判定，连接着的应用操作用户看到的浏览器标签页，再把结果交回引擎。

## 声明设备

`initialize` 总要带 `clientInfo`，还可以带：

```json
{
  "device": {"id":"macbook-pro","name":"MacBook Pro"},
  "tools": [{
    "id":"browser",
    "description":"Ollupi 应用里的浏览器",
    "tools":[{"name":"browser_click","description":"…","inputSchema":{"type":"object"},"annotations":{},"describe":true}]
  }]
}
```

设备 ID、提供方 ID 和工具名只能是 1–64 个字母、数字、`_`、`-`。一份声明里工具名不能重复，参数 schema 必须能解析。声明只在连接在线期间有效，不落库；两条连接声明同一个提供方或工具时，agent 看到最后连上的那份。

引擎选设备的顺序是：同一提供方上一次调用所在的设备、提交本轮消息的设备、最后连上的可用设备。浏览器标签页这类有状态工具因而会尽量留在原设备。

## 持久的调用生命周期

设备调用不是同步 RPC，而是会话日志里的条目。轮次让出执行槽位，会话状态变成 `waitingOnClient`。设备既能从 `item/changed` 看见调用，也能用 `clientTool/list` 拉取；断线重连后再列一次，就能找回已经在等的工作。

工具可以声明 `describe: true`。这种调用先进入 `describe` 阶段：设备用 `clientTool/describe` 交回给人看的 `text`，以及用于权限匹配的稳定 `match`（例如网站主机名）。引擎据此应用权限规则和审批；放行后才进入 `call` 阶段。设备若无法描述，可以用带 `error` 的 `clientTool/result` 在未执行时结束它。

两个阶段各最多等待 120 秒。超时后调用失败：描述阶段明确写“什么也没做”，执行阶段则提醒结果未知、重试前先核实。截止时间写在会话日志里，服务器重启不会重置。

## 方法

| 方法 | 用途 |
|---|---|
| `clientTool/list` | 按时间列出正等这条连接的 `device.id` 处理的调用。 |
| `clientTool/describe` | 为 describe 阶段的调用提交 `{threadId, itemId, text, match}`。 |
| `clientTool/result` | 用 `output` 或 `error` 结束调用，还可带生成的文件。 |
| `clientTool/readFile` | 读取调用参数明确点名的工作区环境文件。 |

连接没有在 `initialize` 中声明设备时，这四个方法都返回 `-32022`。条目已经失效或不属于这台设备时返回 `-32012 noSuchRequest`。

`clientTool/result.files` 是 base64 编码的 `ClientToolFile`。输出最多 1 MiB，每个文件最多 8 MiB，保存到会话环境为该工具提供方保留的文件夹。`clientTool/readFile` 也返回 base64；它只能读工具声明的 `fileArguments` 对应参数实际点名的路径，并照常经过环境的沙箱读权限检查。

`ItemRow.client` 持久记录阶段、设备 ID 与名称、权限匹配内容、文件路径、发起/截止时间，以及是否已经收到描述。客户端应渲染这份日志状态；在线设备注册表本身有意不持久化。

## 代码位置

协议类型和处理函数在 `gateway/devices.go`；在线注册表与声明校验在 `device/device.go`；持久派发、超时、结果和文件处理在 `run/device.go`、`app/devices.go`。
