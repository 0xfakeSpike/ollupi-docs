# Desktop architecture

Desktop is a client of an Ollupi server. In local mode it manages two bundled executables; in remote mode those services belong to the selected deployment.

| Part | Local mode | Remote mode |
| --- | --- | --- |
| Electron main process | Owns windows, native IPC, the built-in browser, updates, presence sampling and the saved server list | Same |
| Renderer | Connects directly to the selected Ollupi WebSocket gateway and mirrors server state in Zustand domains | Same |
| Ollupi | Bundled `ollupi serve` on `127.0.0.1:59188` | Runs on the selected server |
| Sandbox | Bundled `ollupi-sandbox-macos` on `127.0.0.1:59191` | An external Mac runner or Cloudflare provider configured by that deployment |

The renderer does not tunnel gateway traffic through Electron IPC. The main process supplies the selected URL and token, installs Cloudflare Access headers for that host, and the renderer creates the typed JSON-RPC WebSocket connection itself.

The built-in browser is a device capability. During `initialize`, Desktop declares this Mac and its `browser_*` tools. Ollupi records a device-tool call as a durable wait; Desktop observes it through `item/changed` or `clientTool/list`, describes the target host, performs the action in the main process, and returns `clientTool/result`. There is no sidecar browser HTTP proxy.

Local startup is ordered: start the runner, pass its URL and token to Ollupi, wait for the gateway, then connect the renderer. Switching to a remote server or quitting stops only the local pair managed by Desktop.

Current code: `apps/desktop/src/main/index.ts`, `localServer.ts`, `renderer/src/gateway/session.ts`, `renderer/src/domains/device.ts`, and `shared/browserTools.ts`.

For component and brand guidelines, see the Desktop [design guide (Chinese)](https://github.com/0xfakeSpike/ollupi-desktop/blob/v0.8.23/packages/ui/DESIGN.md).
