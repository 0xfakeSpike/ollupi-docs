# 在一台常开的机器上运行 Ollupi

适合希望退出 Desktop 后任务继续运行的人。只在本机使用时，[Desktop 自带两个服务](/zh/app/install)，无需另装。下面先在一台 Mac 上跑通单机部署，再决定是否需要常驻或远程访问。

## 1. 准备执行环境

这里假定你已按 [Mac runner 配置示例](https://github.com/0xfakeSpike/ollupi-desktop/blob/main/docs/remote-mac-mini.md) 启动独立 runner，开启 `manageWorkspaces`，监听回环地址 59191。让 runner 拒绝读取本例的 `~/.ollupi-server/data`，把工作目录放在数据目录外。不要同时启动占用同一端口的 Desktop 本机服务。

在启动引擎的终端设置 `OLLUPI_SANDBOX_TOKEN` 为 runner 使用的同一个密钥。用下面的命令检查，预期 HTTP 200。失败时先修 runner 配置。使用 Cloudflare bridge 的部署改看[提供者配置](/zh/integrate/deploy)。

```bash
curl -i -H "Authorization: Bearer $OLLUPI_SANDBOX_TOKEN" http://127.0.0.1:59191/health
```

## 2. 启动网关

需要 Go、C 编译器、OpenSSL，且 Go 安装目录在 PATH 中。下面创建独立的服务目录，使用两个不同的随机密钥。**运行最后一行前**把两个密钥保存到私密的凭据管理器。重启时复用原值，重复生成会让已保存的连接失效。

```bash
go install -tags sqlite_fts5 github.com/0xfakeSpike/ollupi/cmd/ollupi@v0.35.39
export OLLUPI_MAC_SANDBOX_URL=http://127.0.0.1:59191
export OLLUPI_MAC_SANDBOX_MODE=workspace
export OLLUPI_MAC_SANDBOX_TOKEN="${OLLUPI_SANDBOX_TOKEN:?Set the runner token}"
export OLLUPI_GATEWAY_TOKEN="$(openssl rand -hex 32)"
export OLLUPI_OPERATOR_TOKEN="$(openssl rand -hex 32)"
ollupi serve --home "$HOME/.ollupi-server" --listen 127.0.0.1:7777 --allow-origin ollupi
```

成功时会看到网关地址和身份列表。保持进程运行，另开终端执行 `curl -i http://127.0.0.1:7777/healthz`。收到 200 只说明网关在监听。出现多个提供者时用 `--default-sandbox mac` 指定默认值。

## 3. 用 Desktop 验证一轮

1. 如果 Desktop 在另一台机器上，在那台机器执行 `ssh -N -L 7777:127.0.0.1:7777 user@server`，替换登录名和主机名，保持隧道打开。直连远程服务使用配置过 TLS 的 `wss://` 地址。
2. 在 **设置 → 服务器** 添加 `ws://127.0.0.1:7777`。空库的第一个身份是 `admin`。填入运营者密钥实际值，加上 `.admin`，例如格式为 `<operator-secret>.admin`。普通网关密钥不能管理模型。权限来自密钥，同一密钥的持有人可以更换已有身份后缀，只在互信范围内共享。
3. 添加模型，在默认工作区发「只列当前目录的文件名，不修改」。检查工具结果，确认回复来自目标环境。再断开重连，确认会话和原消息都在。
4. 退出 Desktop 后也要运行时，用 [launchd](https://github.com/0xfakeSpike/ollupi/tree/main/examples/launchd) 分别托管两个进程，并保持主机唤醒。先停掉手工进程。检查服务账号、home、密钥和端口是否与试跑一致。浏览器操作仍需要已连接的 Desktop。

## 4. 备份与恢复

停止写入后一起备份服务目录下的 `data/` 和 `attachments/`，另行保存 runner 工作目录、启动配置和凭据。部署库含明文密钥，保持 0600 权限。恢复时先在独立目录检查身份、历史、附件和项目路径，避免两份服务同时发送定时消息。

[部署参数、NAS 和 TLS](https://github.com/0xfakeSpike/ollupi/blob/main/docs/serve.md) · [连接排错](/zh/app/troubleshooting) · [运维检查](/zh/integrate/operations)
