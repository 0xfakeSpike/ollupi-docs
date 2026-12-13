# 一台机器，五个用户，十六个槽位

这个实验只改一个变量。用户各自有独立的模型并发额度，重度用户把执行池占满后，再给每人加一道上限。看另外四个人的请求要等多久才能抵达模型。

## 准备

在 macOS 或 Linux 上，准备 Git、支持 [go.mod](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/go.mod) 的 Go 工具链、CGO 和 C 编译器。已有对应版本的源码可直接进入仓库。首次编译可能需要联网下载依赖。

```sh
git clone --branch v0.35.39 --depth 1 https://github.com/0xfakeSpike/ollupi.git
cd ollupi
go test -tags sqlite_fts5 ./bench -run '^TestParked$' -count=1 -v
```

看到 `TestParked` 通过，就已经用真实的调度器和 SQLite 运行了 200 个停放会话和旁边的 8 轮工作。驱动在本机模拟模型和工具，使用临时目录，无需 API 密钥、额外的沙箱服务或桌面应用。

## 先共享，再限制

复制到同一个终端运行。重度用户维持 64 个会话，另外 4 人各维持 2 个。每把密钥允许 2 个在途请求。总池有 16 个槽位。第一轮 `0` 表示沿用总上限，第二轮每人最多占 4 个。

```sh
for cap in 0 4; do
  go run -tags sqlite_fts5 ./bench users -users 4 -c 2 -heavy 64 \
    -slots 16 -user-slots "$cap" -calls 2 -heavy-calls 2 \
    -latency 80ms -jitter 0s -tool 10ms -d 4s
done
```

`-d 4s` 控制持续提交的时间，之后还要等已提交的工作完成。两次输出各找 `class=others` 和 `class=heavy`。`wait_p50_ms` 是提交到模拟模型首次收到请求的中位耗时，`took_p50_s` 则包括后续调用和工具执行。

## 怎样读结果

下面是[一次本机输出](/examples/users-v0.35.39.txt)的摘录。2026 年 12 月 13 日，Apple M6、Go 1.27.5、Ollupi v0.35.39，每种设置一次。

| 每人最多占用 | 其余四人等待 P50 | 重度用户等待 P50 | 其余四人完成轮数 |
|---|---:|---:|---:|
| 16 | 5,694 ms | 4,670 ms | 8 |
| 4 | 9 ms | 5,938 ms | 112 |

看变化方向和代价。第二轮重度用户排得更久，其他用户更早拿到运行机会。每个会话都在上一轮结束后再提交，所以同一段时间里总提交数也变了。一次短跑对机器负载和提交顺序敏感，重复几次并保留全部结果。

若提示缺少 `fts5`，检查命令是否带标签，`go env CGO_ENABLED` 是否输出 `1`。若本机回环监听失败，请检查运行环境能否启动本地 HTTP 测试服务。

[拆开调度器的实现](/zh/journal/fairness) · [查看原版 33 用户实验](/zh/benchmarks/) · [继续做故障注入](/zh/journal/takeover)
