# 构建与发布

Desktop 只发布 Apple silicon（arm64）版本。每个 GitHub Release 包含 dmg、zip 与 `latest-mac.yml`；dmg 用于首次安装，zip 与 yml 供应用内更新。应用目前是 ad-hoc 签名、未做 Apple 公证。

## 当前发布拓扑

Desktop 包含两个独立 Go 可执行文件：

| 产物内路径 | 来源 |
| --- | --- |
| `Ollupi.app/Contents/Resources/bin/ollupi` | `OLLUPI_DIR` 指向的 Ollupi checkout，入口 `./cmd/ollupi`，带 `sqlite_fts5` tag |
| `Ollupi.app/Contents/Resources/bin/ollupi-sandbox-macos` | `OLLUPI_MAC_RUNNER_DIR` 指向的 runner checkout |

本文以 Desktop `v0.8.19`、Ollupi `v0.35.15` 和 runner commit `c9be2fc` 为版本基线。后续发布以实际构建检出为准。

## 构建流程

使用 `package.json` 固定的 pnpm `12.15.0`（可通过 Corepack）；旧版 pnpm 会因 package-manager strict 检查直接拒绝运行。

仓库根目录：

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm protocol:check
pnpm release
```

根脚本的顺序是：

```text
scripts/build-engine.mjs
  ├─ go build -tags sqlite_fts5 ... ./cmd/ollupi
  └─ go build ... .  (ollupi-sandbox-macos)
electron-vite build
electron-builder --mac --arm64 --publish never
```

默认源码目录是 Desktop 的兄弟目录 `../Ollupi` 与 `../ollupi-sandbox-macos`，也可显式设置：

```bash
OLLUPI_DIR=/path/to/Ollupi \
OLLUPI_MAC_RUNNER_DIR=/path/to/ollupi-sandbox-macos \
GOTOOLCHAIN=<已验证的 Go 补丁版本> \
pnpm release
```

发布脚本不会 fetch 或钉住 Go 源码。它会打印引擎的 `git describe`，发现 dirty 只警告；runner 的 revision 连警告也不会自动核对。因此发布前必须人工验证两个 checkout：

```bash
git -C "$OLLUPI_DIR" status --short
git -C "$OLLUPI_DIR" describe --tags --always --dirty
git -C "$OLLUPI_MAC_RUNNER_DIR" status --short
git -C "$OLLUPI_MAC_RUNNER_DIR" describe --tags --always --dirty
```

`packages/protocol` 的生成物来自 `OLLUPI_DIR/gateway/protocol.schema.json`。必须先对同一 checkout 执行 `pnpm protocol:check`；协议 fixture 需要变化时，用 `packages/protocol/scripts/record-session.mjs` 重录。

## 产物核验

```bash
APP=apps/desktop/release/mac-arm64/Ollupi.app
test -x "$APP/Contents/Resources/bin/ollupi"
test -x "$APP/Contents/Resources/bin/ollupi-sandbox-macos"
go version -m "$APP/Contents/Resources/bin/ollupi" | head
go version -m "$APP/Contents/Resources/bin/ollupi-sandbox-macos" | head
codesign --verify --deep --strict "$APP"
```

再从解包后的 app 做一次真实启动检查：Mac runner 的带 token `/health` 通过后，Ollupi 才应在 `59188` 监听；创建一个 GitHub 工作区并执行命令、文件、Git 和终端 smoke。远程模式还要连接配套引擎版本，确认协议 hash 一致。

## 版本号

| 类型 | 写法 | GitHub Release |
| --- | --- | --- |
| 正式版 | `x.y.z` | 不是 prerelease |
| 测试版 | `x.y.z-beta.N` | 必须标为 prerelease |

`apps/desktop/package.json` 的 version、git tag `v<version>`、dmg/zip/yml 内的版本必须一致。不要复用 tag 或给同一版本重传不同产物；客户端按 semver 和文件 hash 工作，复用版本会让已下载内容与 yml 对不上。

## 发布

下面用历史测试版的版本号演示 prerelease 命令。发新版本时替换 tag、标题和产物。发布正式版时省略 `--prerelease`。

```bash
gh release create v0.8.17-beta.40 \
  --prerelease \
  --title "0.8.17-beta.40" \
  --notes-file notes.md \
  <dmg> <zip> latest-mac.yml <runner-source-archive>
```

发布说明至少记录 Desktop、Ollupi、runner 与 Go toolchain 四个版本，以及部署数据库迁移和协议变化。runner 源码随 Release 提供，满足可复现与许可要求。

## 更新器

- 自动检查读取 GitHub `releases/latest`，只会看到正式版。
- 手动「检查更新」还读取 release 列表，因此能发现 semver 更高的 beta。
- zip 下载到 Electron `userData/update/<version>/`，校验 `latest-mac.yml` 的 sha512 后解包。
- 应用必须位于 `/Applications`；重启安装时替换 app bundle。
- 未公证应用首次打开仍可能被 Gatekeeper 拦截，见[安装与上手](/zh/app/install)。

## 发版后确认

```bash
curl -sI https://github.com/0xfakeSpike/ollupi-desktop/releases/latest/download/latest-mac.yml
curl -s 'https://api.github.com/repos/0xfakeSpike/ollupi-desktop/releases?per_page=5' \
  | grep -E '"tag_name"|"prerelease"'
```

同时从 Release 下载一份全新 dmg 安装测试，不能只运行本地 build 目录。

## 代码位置

| 位置 | 职责 |
| --- | --- |
| 根 `package.json` | `engine:release`、`release` |
| `scripts/build-engine.mjs` | 构建两个 Go 二进制 |
| `apps/desktop/electron-builder.yml` | app、dmg、zip 与 extraResources |
| `apps/desktop/src/main/update.ts` | 检查、下载、校验和安装 |
| `packages/protocol/scripts/generate.mjs` | 协议生成与一致性检查 |
| `.github/workflows/test.yml` | CI typecheck、test、protocol check |
