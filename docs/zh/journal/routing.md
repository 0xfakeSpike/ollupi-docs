# 先读项目，再分派

2026 年 12 月 13 日 · Super Agent 与工作区

“更新安装说明。”这句话放在 Ollupi 的引擎、桌面端和文档仓库里就有歧义。安装包由 Desktop 发布，启动服务的参数在引擎里，用户第一次读到的步骤又在本站。如果只凭名字选一个项目，助手可能写出一份完全正确、却没人看到的说明。

## 让项目解释自己的职责

12 月 4 日，Desktop 把[新的事交给 Super Agent](https://github.com/0xfakeSpike/ollupi-desktop/commit/c2896a216bc36159b4877e6753a310c956dd2fad)。统一入口省去了用户选项目的步骤，也把选错项目的代价转交给了系统。

一个办法是定期为所有仓库生成摘要。它需要决定何时作废，也很容易漏掉刚刚在本地编辑的改动。这里选择了更小的读取范围。先列出工作区，再对候选项目[按需读根目录里的 README](https://github.com/0xfakeSpike/ollupi/commit/e9ecbfdaeb82ca22d6b5b62ee57dd741e80c50fb)。文件刚改完，下一次读取就能看到。Desktop 同时[显示这次读取](https://github.com/0xfakeSpike/ollupi-desktop/commit/6a997b30940aa89ab73d9ea15474a03afe8046b2)，人能检查它查过哪些项目。

缺文件会得到空内容，可以再参考名称、目录和已有会话。代价是多一次读取，仍可能需要向人澄清。文件里的文字只提供项目背景，不能替用户授予权限。

## “交出去了”要留下什么

假设已有一条待办，目标项目刚建好会话，第一条消息却被拒绝。此时若把待办标成已分派，人就会等一项永远不会开始的工作。

因此，新建目标会话、关联待办和投递首条消息一起成功或一起失败。成功只说明工作已送达。执行过程中遇到审批，仍需去目标会话处理。[亲自走一次分派流程](/zh/app/delegate)

## 怎样验证

[中枢测试](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/tool/builtin/hub/hub_test.go)先读不存在的文件，再写入、改写同一份小写 `readme.md`。预期依次读到空串、`first`、`updated`。另一个用例故意提交空消息，应留下零个目标会话，待办仍然开放。换成有效消息，恰好出现一个关联的会话。这些断言覆盖交接机制，选对项目的概率仍需用实际任务评估。

在引擎仓库的 `v0.35.39` 运行

```sh
go test -tags sqlite_fts5 ./tool/builtin/hub -count=1 -run '^(TestWorkspaceReadme|TestAHandOffStartsLinksAndSendsTogetherOrNotAtAll|TestTheHubHandsOutWorkAndFollowsIt)$' -v
```

[回到开发年表](/zh/journal/)
