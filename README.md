# Ollupi Docs

[中文站](https://0xfakespike.github.io/ollupi-docs/zh/) · [English](https://0xfakespike.github.io/ollupi-docs/) · [Engine](https://github.com/0xfakeSpike/ollupi) · [Desktop](https://github.com/0xfakeSpike/ollupi-desktop)

Ollupi 是面向大规模云端 Agent 服务的 Go 运行时。首页让同行用一个多用户调度实验理解池化的价值。手册从无密钥实验开始，Desktop 和 iOS 是运行时的应用案例。开发手记把系统设计、取舍、提交、测试和原始测量连在一起。

| 读者的问题 | 中文 | English |
|---|---|---|
| 为什么长会话可以共享执行资源？ | [运行时设计](docs/zh/intro/why.md) | [Design](docs/en/intro/why.md) |
| 一个用户会不会让整个服务排队？ | [复现实验](docs/zh/app/experiment.md) | [Local lab](docs/en/app/experiment.md) |
| 怎样跑起来？ | [手册](docs/zh/app/index.md) | [Handbook](docs/en/app/index.md) |
| 有哪些工程取舍可以验证？ | [开发手记](docs/zh/journal/index.md) | [Journal](docs/en/journal/index.md) |

## Local development

Use the pnpm version in [package.json](package.json). Keep this repository beside `ollupi` and `ollupi-desktop`, or set `OLLUPI_SOURCES` to their common parent. Both checkouts supply build inputs. The engine checkout needs release tags.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

## Before publishing

1. Read the [version baseline](docs/.vitepress/engine.json). Compare changes in both source repositories since those tags. Check UI labels in Desktop’s renderer messages, runtime behavior against the scheduler and store, and deployment examples against the launcher. Preserve benchmark versions and historical articles.
2. Update the paired pages under `docs/zh` and `docs/en`. Keep published URLs. Register new topics in [navigation](docs/.vitepress/navigation.ts) and update the relevant index. Keep benchmark inputs, raw outputs and conclusions together.
3. After reviewing the changes, record the engine tag, schema SHA-256 and Desktop tag in the baseline. Run the checks below. The schema digest detects changes that can affect applications.

```bash
DOCS_STRICT=1 pnpm build
pnpm preview
```

The build checks matching source paths, rendered internal links and anchors. Each article must belong to one tab. Every sidebar in a section must list the same articles in the same order, with cross-section links kept in the body. The single benchmark report uses its page outline. Strict mode also fails on version or schema drift. A push to main publishes the site. The scheduled build reports drift without changing the reviewed baseline. See [deployment workflow](.github/workflows/deploy.yml).


## 续写开发手记

先写一个能被反例推翻的判断，例如“旧持有者恢复后无法再写分片库”。再写清故障如何发生、在哪一层阻止、仍然挡不住什么。附带固定的提交链接和能单独运行的测试。在两种语言的年表和侧栏登记。可以沿用[分片接管](docs/zh/journal/takeover.md)的结构。

新增测量时记录版本、机器、负载、重复次数、计时起止点与原始输出。保留退化的一方。小规模复现实验单列，避免覆盖历史基线。首页的两种上限对应同一版本的两份原始结果，不在实测点之间插值。

在两个源码仓库都有完整提交和版本标签时运行 `pnpm check:evidence`。它在本地 Git 中检查手记与首页引用的提交、文件和手记中的测试名称，并比对中英文引用。实际执行仍需在引擎仓库运行文中的测试命令。
