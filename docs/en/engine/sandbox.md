# Sandbox

The sandbox is the execution boundary for commands and file operations. Tools
use `sandbox.Box`; Ollupi chooses a `sandbox.Provider` from the conversation's
environment and keeps that environment's provider state. An approval decides
whether a tool call may run. The Box and its provider decide what the approved
call can reach. See [Approvals and permissions](/engine/permissions).

## Layers and ownership

| Layer | Responsibility |
| --- | --- |
| Tool approval | Whether this call is allowed, denied, or sent to the user for approval |
| `sandbox.Box` | Commands, files, terminals, network transport, writable roots, and whether a command can request full access |
| `sandbox.Provider` | Opens one Box for an Ollupi environment, restores provider state, and removes provider-owned resources |
| Ollupi environment | Records the provider ID, user-selected config, and opaque provider state; conversations in the same environment share its Box |

Ollupi currently ships clients for two external execution services: the
independent macOS runner and a Cloudflare sandbox bridge. An embedding host may
register another provider in `host.Config.Sandboxes` and choose the initial one
with `host.Config.Sandbox`.

## Box and environment lifecycle

`sandbox.Box` is the only interface used by command and file tools. It covers
finished and streaming commands, file metadata and I/O, moves, recoverable
trash, login terminals, path canonicalization, writable-root checks, network
transport, and a human-readable policy summary.

`environment.Boxes` opens a provider lazily the first time an environment is
used. Concurrent opens of the same environment are coalesced. The returned Box
is shared by conversations in that environment until it is closed. Provider
state, such as a Cloudflare sandbox ID, is committed through `Env.Keep` before
the Box is returned, so a restart can reconnect to the same resource.

Deleting an environment closes its Box and calls `Provider.Remove`. The
Cloudflare provider deletes its remote sandbox. The Mac runner deliberately
leaves its directory on disk for recovery or manual cleanup.

Every thread records both a workspace and an environment. Omitting a project
selects the chosen environment's scratch workspace. A repository project can
use any environment owned by the same user and gets a checkout there; scratch,
hub and legacy fixed-folder projects can use only their saved environment.
The first environment cannot be deleted. Another environment remains in use
while any thread selects it or any non-scratch workspace is still bound to it.

## Independent Mac runner

`ollupi-sandbox-macos` is a separate Go executable. It must run on macOS as a
non-root account and uses Seatbelt for limited commands. Every HTTP and
WebSocket route requires the same bearer token. The token is exactly 32 random
bytes encoded as 64 lowercase hexadecimal characters.

It exposes two contracts:

| Driver | Runner setting | Capability |
| --- | --- | --- |
| `mac-workspace` | `manageWorkspaces: true` | One directory per `<profile>/<environment>`, files, commands, GitHub checkouts, streaming processes, and optional terminals |
| `mac-jobs` | `jobs` map | Read-only files under one root and fixed, locally configured job names; callers cannot supply argv or environment variables |

Managed environments live below the runner's configured `workspace`. Project
repositories are checked out below
`<workspace>/<profile>/<environment>/repositories/<owner>/<repo>`. Ordinary
commands have networking disabled. A dedicated checkout operation accepts only
GitHub HTTPS or SSH URLs and uses the runner account's non-interactive Git
credentials.

`allowTerminal` enables a login shell. `allowHostAccess` lets managed requests
address allowed host paths and request full-access commands. Both are false by
default and should be enabled only when every holder of the runner token is
trusted. Paths in `denyRead` remain withheld even from terminal and full-access
commands.

The runner binds `127.0.0.1:59191` by default. A non-loopback listener requires
the runner's own TLS certificate and key. The certificate SAN must match the
hostname in the Ollupi endpoint, and the Ollupi host or container must trust
its issuer. The engine accepts plain HTTP only for `127.0.0.1` or `::1`, does
not follow redirects, and requires HTTPS everywhere else. Keep a LAN listener
behind a host firewall and off the public internet.

Desktop starts the engine and runner as separate loopback processes. It enables
managed workspaces, terminal and host access for that trusted local pair,
withholds the Ollupi data directory, and passes the runner to the engine as an
ephemeral endpoint. See [Local Ollupi and Mac Sandbox](/desktop/sidecar).

## Cloudflare provider

The Cloudflare provider connects to an authenticated bridge. It creates one
remote sandbox for each Ollupi environment, records the returned sandbox ID in
that environment's state, and reconnects to it after an engine restart. If the
bridge no longer has the sandbox, the provider creates a replacement and saves
the new ID. Removing the environment deletes the remote sandbox.

The default root is `/workspace`. A saved `root_path` or the standalone
`--cloudflare-root` flag may select a directory below `/workspace`; the provider
creates it and rejects roots outside `/workspace`. Commands, file operations,
streaming processes and PTY sessions go through the bridge. The remote sandbox,
not the Ollupi process, is the isolation boundary.

The bridge URL and bearer token are deployment credentials. Standalone
`ollupi serve` loads them from `data/deployment.sqlite`; obsolete
`SANDBOX_API_URL` and `SANDBOX_API_KEY` variables are not read by that command.
An application embedding Ollupi may still construct `cloudflare.Provider`
itself from any configuration source.

## Saved endpoint configuration

Standalone Ollupi and Desktop share
`<Ollupi home>/data/deployment.sqlite`. Its `sandbox_endpoints` table stores the
driver, URL, token and optional root path. Tokens are plaintext in the database,
so the file must remain a regular file with mode `0600` and the data directory
must remain private (`0700`). Do not publish the database as ordinary config.

Mac endpoint resolution is intentionally explicit:

1. `OLLUPI_MAC_SANDBOX_URL` plus `OLLUPI_MAC_SANDBOX_TOKEN` selects an endpoint
   for this start. `OLLUPI_MAC_SANDBOX_MODE=workspace` selects
   `mac-workspace`; otherwise the driver is `mac-jobs`.
2. The validated explicit endpoint replaces the saved `mac` row unless
   `OLLUPI_MAC_SANDBOX_EPHEMERAL=1` is set.
3. With no explicit URL, Ollupi loads the entire saved `mac` row. A token or
   mode variable by itself does not partially override it.

Cloudflare is loaded from its saved `cloudflare` row. If both Mac and
Cloudflare providers are available, `ollupi serve` requires
`--default-sandbox mac` or `--default-sandbox cloudflare`. With exactly one
provider it is selected automatically. Details for a standalone or container
deployment are on [Multi-user deployment](/integrate/deploy).

## macOS execution policy

The runner's local sandbox has three modes:

| Mode | Reads | Writes | Process policy |
| --- | --- | --- | --- |
| `read-only` | Allowed except denied paths | `/dev/null` only | Seatbelt |
| `workspace-write` | Allowed except denied paths | Command roots, selected caches and temporary directories, except protected paths | Seatbelt |
| `full-access` | Host access | Host access | Direct, except explicit `DenyRead` paths can still be withheld with a small Seatbelt profile |

Limited commands receive a small environment-variable allowlist and have no
network by default. Built-in deny rules cover common cloud, Git, package
manager, browser and AI-tool credentials. Hosts may add `DenyRead`; Desktop
adds its Ollupi data directory. Protected names such as `.envrc`, `.gitconfig`,
`.vscode`, `AGENTS.md`, `.claude` and `.mcp.json` cannot be created anywhere
below a writable root, because other programs may execute them later.

An approved `require_escalated` command can run with the host environment and
without the ordinary workspace/network policy only when `Box.CanEscalate()` is
true. Explicit `DenyRead` paths remain withheld on the Mac runner. Remote Boxes
define their own boundary: the Cloudflare provider can give a command full
access inside its remote sandbox, while the fixed-jobs Mac driver cannot
escalate arbitrary commands.

## Security boundaries

- A bearer token authenticates a runner client; it is not a substitute for
  TLS, a host firewall, or a dedicated service account.
- `denyRead` is a denylist, not a complete read allowlist. Keep unrelated
  secrets out of the runner account.
- `allowTerminal` exposes the account's login shell. `allowHostAccess` exposes
  allowed host paths and escalation. They materially widen access.
- Managed command networking is disabled, but the dedicated GitHub checkout
  operation uses the runner account's network and credentials.
- The Mac provider keeps environment directories when environments are
  removed. The Cloudflare provider deletes its provider-owned sandbox.
- Approval policy and sandbox policy are separate: an approved call can still
  fail at the sandbox boundary, while a permissive sandbox does not bypass an
  approval decision.

## Code locations

| Repository and path | Responsibility |
| --- | --- |
| `ollupi/pkg/sandbox/` | `Box`, `Provider`, `Machine`, remote adapter and shared path checks |
| `ollupi/environment/environment.go` | Lazy provider open, Box sharing, state persistence and removal |
| `ollupi/sandbox/macrunner/` | Engine-side fixed-jobs and managed-workspace clients |
| `ollupi/sandbox/cloudflare/` | Cloudflare provider, bridge client, files, processes and PTY |
| `ollupi/sandbox/endpoints/`, `ollupi/cmd/ollupi/sandboxes.go` | Deployment database, migrations, endpoint precedence and provider selection |
| `ollupi-sandbox-macos/main.go`, `workspace.go` | Authenticated runner server and managed-workspace bridge |
| `ollupi-sandbox-macos/sandbox/` | Seatbelt policy, files, processes, terminals, proxy and denial reporting |
