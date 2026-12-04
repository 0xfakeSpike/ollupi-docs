# 身份与在场时间

网关把“连接以哪个身份操作”和“这个 token 是否有部署运营者权限”分开。每条连接都能读取、重命名自己的身份；只有运营者连接能列出、新建、删除全部身份，或重命名别的身份。

## 身份

| 方法 | 权限 | 参数 | 结果 |
|---|---|---|---|
| `user/read` | 当前身份 | 无 | `{user: UserRow}` |
| `user/update` | 当前身份；运营者可改任意身份 | `id`、`name` | `{user: UserRow}` |
| `user/list` | 运营者 | 无 | `{data: UserRow[], seq}` |
| `user/create` | 运营者 | `name` | `{user: UserRow}` |
| `user/delete` | 运营者 | `id` | `{}` |

`UserRow` 是 `{id, name}`。名称去掉首尾空白后须为 1–120 个 Unicode 字符。新建身份时同时建立它的设置和第一个执行环境；服务器部署还可以通过 `Welcome` 钩子安装起始技能。

删除身份会删除它的会话、设置、记忆、技能、执行环境、沙箱状态、终端和附件。以下情况拒绝删除：目标就是运营者连接当前所扮演的身份、它是部署最后一个身份、或它还有排队/运行中的轮次。数据库事务先提交，外部沙箱和附件再清理；因此清理报错时，身份可能已经删掉，但外部数据没有完全清干净。

`user/changed` 在新建或重命名后发送 `{user, seq}`。运营者收到全部身份的变化，普通连接只收到自己的。删除没有 `user/changed`；运营者在 `user/delete` 成功后应重新调用 `user/list`。

`ollupi serve` 的 token 是 `<密钥>.<身份>`。网关密钥只给普通身份权限；另一把运营者密钥让连接在扮演点号后的身份时同时拥有运营者权限。管理员能力来自密钥，不来自某个特殊身份名。

## 在场时间

在场时间（presence）是客户端观察到的注意力，不是进程运行时长。客户端这样记录一段时间：

```json
{"method":"presence/record","params":{"rows":[{
  "id":"window-42:17","threadId":"…","workspaceId":"…",
  "state":"seen","start":"2026-12-04T09:00:00Z","end":"2026-12-04T09:03:12Z"
}]}}
```

每次最多 50 行。`state` 的取值：

- `seen`：正在看一个会话，必须带 `threadId`。
- `in_app`：应用在前台，但没有打开某个会话；不能带 `threadId`。
- `elsewhere`：应用不在前台；不能带 `threadId`。

`start` 必须早于 `end`。用同一个 `id` 重发时只能延长原行的结束时间，不能把它挪到别处，因此客户端重试不会重复计时。

`presence/summary` 接受 `from`、`to`、`groupBy` 和可选的 `offsetMinutes`。区间是半开区间，跨边界的时间段会被裁到边界。`groupBy` 是 `thread`、`workspace`、`day` 或 `app`；每行是 `{key, seconds}`。按天分组时按调用方的 UTC 偏移切日；按整个应用分组时 `key` 为空。系统有意不计用户在其他应用里的时间，所以总和只是注意力的下限。

## 错误与代码位置

- 普通连接调用运营者方法返回 `-32022 forbidden`。
- 身份不存在返回 `-32004`；名称或在场记录不合法返回 `-32602`；删除仍有活动轮次的身份返回 `-32016`。
- 协议类型在 `gateway/protocol.go`，处理函数在 `gateway/owned.go`，身份规则在 `app/users.go`，在场校验和聚合在 `app/presence.go`、`store/sqlite/presence.go`。
