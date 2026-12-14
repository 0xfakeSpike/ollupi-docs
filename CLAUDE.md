# CLAUDE.md

## 站点结构

源文件按语言分成两棵树：`docs/en/` 和 `docs/zh/`，两边目录和文件名一一对应（`docs/en/engine/x.md` ↔ `docs/zh/engine/x.md`）。网址上英文为主：`docs/en/` 由 `config.ts` 的 `rewrites` 映射到站点根路径（`/engine/x`），中文在 `/zh/engine/x`。导航在 `docs/.vitepress/navigation.ts` 里统一维护两种语言。顶部切换栏目，左侧只列本栏目文章，右侧只列本页小节。单篇报告只用页内提纲。每篇文章只归一个栏目，跨栏目链接放在正文。

先写中文，中文定稿后再照着写英文。英文页还没写时，页首写明并链接中文版。

每篇文章是一个目录：`docs/en/articles/<NN>-<slug>/index.md` 和 `docs/zh/articles/<NN>-<slug>/index.md`，`<NN>` 是两位序号，按动笔先后接着往下编，让目录按时间排序；同一篇文章两边用同一个序号和 slug。插图和正文放在同一个目录里，用相对路径引用（`![…](./fig-1-intro.svg)`）。构建时图片会带上内容哈希，引用的文件不存在时构建直接失败。`config.ts` 的 `rewrites` 去掉序号，把文章目录映射成 `/articles/<slug>`，网址不带结尾斜杠，已经发出去的链接不要改。站内链接文章时写网址（`/zh/articles/<slug>`），不写目录名。两边页首互相链接，发布后在两边的 `articles/index.md` 和 `journal` 的产品随笔组 里登记。

插图如果是脚本生成的，脚本放在 `scripts/figures/<slug>.py`，按语言输出到对应的文章目录 `docs/<lang>/articles/<NN>-<slug>/`（`python3 scripts/figures/<slug>.py zh`、`... en`），生成结果提交进仓库。只有需要固定网址的文件（favicon、logo、给外站引用的社交卡片图、两种语言共用的可运行示例）才放 `docs/public/`。文章的分享卡片图放在 `docs/public/og/<slug>.png`（1200×630），在两种语言的 frontmatter 里写 `image: /og/<slug>.png`，`config.ts` 的 `transformHead` 据此生成 og 和 twitter 标签；源文件放 `scripts/figures/<slug>-og.svg`。

## 站点主线

Ollupi 是为大规模云端 Agent 服务设计的 Go 运行时。首页由 `Landing.vue` 展示多用户调度实验，数据要能对应到原始输出。Desktop 与 iOS 是应用案例。

- 同行从 `intro/why` 进入，读懂池化、持久化、沙箱边界和故障恢复。深入机制在 `engine/`，测量在 `benchmarks/`。
- 体验者从 `app/index` 进入。先提供无密钥的本机实验，再介绍 Go 宿主、独立服务和应用案例。部署与宿主参考保留 `operate/` 和 `integrate/` 路径。桌面使用问题登记在 `reference/features`。
- 开发记录从 `journal/index` 进入。每篇用具体故障、设计取舍、提交、复现命令和证据边界展开。应用的实现细节放在 `desktop/`。打包发布和协议生成由各代码仓库维护。
- `articles/` 保留原随笔，待验证设想归入路线图。写作与测量规范见仓库 README。

## 术语

全站统一，第一次出现时括号注英文：agent（不译，"代理"只指网络代理）、子 agent、会话（thread）、轮次（turn，口语可说"一轮"）、条目（item）、槽位（slot）、分片（shard）、租约（lease）、宿主（host）、审批策略（严格 / 适中 / 宽松）、全权（full access，引擎里叫 escalation；界面上写"完全访问"）。

## 发布基线与检查

`docs/.vitepress/engine.json` 记录运行时基线 `version`、契约摘要 `protocolSha256` 和桌面基线 `desktop`。基准页保留测量版本。历史文章和路线图不能代替当前行为说明。

1. 比较两个仓库从上次基线开始的提交。按入口、操作、数据、错误恢复检查受影响的页面。引擎重点看 `gateway`、`app`、`host`、`policy`、`prompt`，Desktop 从主进程、渲染进程和双语界面文案交叉核对。
2. 同步两种语言与示例。复跑受影响的手册与手记用例，核对原始指标的口径。
3. 核对后才更新基线，执行 `DOCS_STRICT=1 pnpm build`。版本或摘要不符时严格构建失败。平常构建仍显示差异。中英文文件缺失、站内页面或锚点失效也会使构建失败。

## 写法

- 操作步骤和配置示例描述当前发布版本。升级会影响既有数据或要求操作时，在对应步骤说明适用条件。
- 引用实测数据时保留测量版本、机器、负载和原始数据链接。测量使用模拟模型时应写明。
- 实现细节以对应版本的源码为准。未实现的工作归入路线图，并说明验收条件。
