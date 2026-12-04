# Configuration internals

Configuration is split by owner:

| Store | Contents |
| --- | --- |
| `<OLLUPI_HOME>/data/store.sqlite` | Identities, conversations, memories, todos, per-user settings and runtime state |
| `<OLLUPI_HOME>/data/deployment.sqlite` | Shared model catalog and `sandbox_endpoints`, including plaintext API keys and Sandbox tokens |
| Electron `userData/settings.sqlite` | Saved Ollupi servers, the active server, server credentials and this Mac's device id |
| Electron `localStorage` and JSON files | Theme, language, panel state, browser permissions, bookmarks and history |

`OLLUPI_HOME` defaults to `~/.ollupi`. `deployment.sqlite` must be a private regular file with mode `0600`; its parent is private as well. Desktop beta.40 and Ollupi `v0.35.14-beta.8` use this split. Older `sandbox-settings.sqlite` endpoints are imported once and the source file is retained.

The local Mac runner's `mac-managed` row records its loopback URL, token and base directory. Standalone Ollupi uses provider rows such as `mac` and `cloudflare`. Saving the local Mac settings applies on the next local start; saving Cloudflare settings restarts the Desktop-managed Ollupi.

The gateway protocol is generated from Ollupi's `gateway/protocol.schema.json`. `pnpm protocol:check` must pass against the same engine checkout used to build the bundled `ollupi` binary.
