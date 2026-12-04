# Build and release

The desktop app is released on GitHub Releases for Apple silicon only; each release has a dmg, a zip and `latest-mac.yml`. The dmg is for first installs, the zip for automatic updates. The app is ad hoc signed and not notarized by Apple, so the updater is written in-house rather than using Squirrel.Mac. Use the pnpm `12.15.0` pinned by `package.json`; package-manager strictness rejects older pnpm before a script runs.

`pnpm release` first runs `scripts/build-engine.mjs`. It builds two independent executables from `OLLUPI_DIR` and `OLLUPI_MAC_RUNNER_DIR` (defaulting to sibling `Ollupi` and `ollupi-sandbox-macos` checkouts), then Electron Vite and electron-builder package them as `Resources/bin/ollupi` and `Resources/bin/ollupi-sandbox-macos`.

The build script does not pin or fetch either Go source revision. It prints the engine's `git describe` and only warns on a dirty checkout; it does not validate the runner revision. A release operator must check both trees, run `pnpm protocol:check`, build with the approved `GOTOOLCHAIN`, and record all three versions in the release notes.

This guide uses Desktop `v0.8.19`, Ollupi `v0.35.15`, and runner commit `c9be2fc` as its baseline. Record the exact source revisions used for each release.

Prereleases must be marked as GitHub prereleases. Automatic checks use `releases/latest` and therefore see stable releases; a manual check also considers semver-valid beta releases.
