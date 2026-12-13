# 断线后，这条消息发出去了吗？

2026 年 12 月 12 日 · Desktop 与引擎

按下发送，服务端已经写入，确认包却没回来。在屏幕上，这和请求根本没到达看起来一样。重发可能多出一份工作，放弃又可能丢掉整件事。

## 在点击时确定身份

如果先建会话，再设审批策略，最后发消息，每两步之间都可能断线。12 月 12 日的[引擎改动](https://github.com/0xfakeSpike/ollupi/commit/2d5df139e873afb7b0824b956d47f7839d035d66)把首条输入和会话设置合在一次提交里。Desktop 先生成会话 UUID。同一次发送的重试沿用这个值，服务端据此识别已经完成的创建。

为什么不用消息内容去重？同一个人完全可能在不同时间主动说两次“再查一遍”。需要认出的是那一次点击。已有会话里的追加输入也有自己的请求标识。

## 自动再试一次的边界

前一天，[断线时保留已加载的时间线](https://github.com/0xfakeSpike/ollupi-desktop/commit/8417e2b982be1894cc165d935bb4b5ca0b52a172)解决了看不见历史的问题。接着，[Desktop 的提交逻辑](https://github.com/0xfakeSpike/ollupi-desktop/commit/6ead416ab969c473b97fb32d5d487ed1c8e79b92)给发送加了有限的恢复路径。只有连接关闭或请求超时，才短暂等候重连。仍是原来的后端、协议摘要也匹配时，再提交一次。用户换了服务，旧请求就留在原处。

[实现中的 submit](https://github.com/0xfakeSpike/ollupi-desktop/blob/v0.8.52/apps/desktop/src/renderer/src/domains/conversation.ts)把这些条件集中在一起。代价是无法安全确认的请求仍要人回到原会话核对。手动再按发送属于新的操作。工具在执行中断电，则是[另一种不确定性](/zh/journal/recovery)。

## 让测试故意发两次

[网关回归测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/gateway_test.go)检查三次读回的状态。

| 输入 | 持久化结果 |
|---|---|
| 空白首条消息 | 读不到这个会话 |
| 同一个 UUID 提交两次有效首条消息 | 一个轮次，一个条目 |
| 同一请求标识追加两次 | 总共两个条目 |

这是对服务端去重的验证。桌面端的断线重连条件可在上面的实现里单独检查。

在引擎仓库的 `v0.35.39` 运行

```sh
go test -tags sqlite_fts5 ./gateway -count=1 -run '^(TestAtomicFirstMessageAndRetry)$' -v
```

[回到开发年表](/zh/journal/)
