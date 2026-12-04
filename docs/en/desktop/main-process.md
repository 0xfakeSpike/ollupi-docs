# Main process

The Electron main process owns app lifecycle and native capabilities. The sandboxed renderer has no Node access and can call only the narrow `DesktopApi` exposed by the preload script.

`src/main/index.ts` wires together:

- `ServerStore`, which keeps the saved server list and credentials in Electron `userData/settings.sqlite`;
- `LocalServer`, which starts and stops the bundled Mac runner and `ollupi serve` pair;
- `Backend`, which resolves the active target and diagnoses HTTP refusal after an opaque WebSocket `1006`;
- the window, updater, notifications, presence sampler and built-in browser.

On **Start on this Mac**, `LocalServer` starts `ollupi-sandbox-macos`, checks `/health` with its bearer token, then starts `ollupi serve --default-sandbox mac`. The child receives `OLLUPI_MAC_SANDBOX_*`, gateway and operator credentials. Both processes stop when the user switches away from the managed server or quits.

Server and device preferences remain in Electron's database. Runtime-owned model and Sandbox configuration lives under `OLLUPI_HOME` in `data/deployment.sqlite`; user conversations and settings live in `data/store.sqlite`. Cloudflare Access headers are added only for the active server host.

The main process owns each browser `WebContentsView`, persistent browser partition, downloads, permissions, history and bookmarks. Device-tool orchestration itself runs in the renderer over the Ollupi gateway; IPC asks the main process only to describe or perform a browser action.
