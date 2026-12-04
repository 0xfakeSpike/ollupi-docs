# History

This page records the order in which Ollupi changed direction and how its three runtime repositories moved together. The reasons for the choices are in the [design decisions](/reference/decisions). The detailed early history remains in the [Chinese version](/zh/reference/history); version and capability statements below were checked again on 2026-12-04.

## Early engine and Desktop history

The first ten stages are a historical account through engine `v0.17.1` on 2026-11-18:

1. **A Go library (Oct 17–23).** The first commit already included the agent loop, scheduling, tools, permissions, Seatbelt, memory, a gateway, cron and SQLite; packages were then reorganized.
2. **One event loop (Oct 24–25).** Ownership and scheduling converged on one reconcile loop, with pending work distinguished from work interrupted after it started.
3. **Slots and a protocol contract (Oct 26–27).** Shared slots bounded active turns, top-level work gained priority, and the protocol schema became generated and checkable.
4. **Library to framework (Oct 28–29).** The project adopted MIT, described itself around a shared execution pool, and tagged `v0.1.0`.
5. **Tools, persistence and benchmarks (Oct 30 – Nov 4).** File and web tools, attachments, search, numbered migrations and the first comparable benchmark suite arrived.
6. **Users, shards and sandbox boundaries (Nov 5–7).** Rows gained users, databases became shards with leases, and command/file/MCP access moved behind `sandbox.Box`.
7. **Environments, connections and routing (Nov 8–13).** Sessions selected execution environments; connection handling, routing and shard placement became separate packages.
8. **Roles and step-by-step runs (Nov 13–16).** Agents became turn-selected roles, subagents reported into their parent turn, and turns became explicit item-by-item state machines.
9. **Conversation-log rebuild (Nov 16–17).** `conversation` made each session an append-only log, with turns and items folded from it and committed changes published through a feed.
10. **Migration and package cleanup (Nov 18).** The rebuilt engine gained migration support and clearer package boundaries; learning and memory controls were separated.

Desktop began on 2026-10-25 as Electron + React with a Go sidecar. Through these ten stages it followed released engine tags in batches and regenerated protocol types. That sidecar description is historical: Desktop no longer embeds that architecture.

## From the log engine to three independent components

Between 2026-11-19 and 2026-11-30 the runtime changed again:

- `a623cb0` (Nov 19) restored background-capable tool calls, with their results returning as reports. `ee39d2c` (Nov 20) added the optional hub.
- `00fd45a` and `d1211d1` (Nov 24) replaced the shared SQLite connection with a four-connection read pool and one serialized write queue; commits publish events in sequence order. `b625f02` added offsets to streamed deltas.
- `c94e0ee` (Nov 25) made `item/delta` the single streaming notification for both agent messages and reasoning.
- `b0bb9dc` (Nov 26) replaced the short-lived eight-role subagent set with three capability-based roles: general, explore and verify.
- `6899bd6` (Nov 28) established one server assembly for `ollupi serve` and Desktop. Device tools made the browser a client/device capability rather than a special embedded backend feature.
- The Nov 30 series added repository workspaces and an external Mac provider (`a616c73`), unified provider settings and persisted roots (`733719a`), managed GitHub checkouts (`13b40b5`), Linux container releases (`cdd4468`), Cloudflare connections loaded from SQLite (`7a3d110`), and the separate `deployment.sqlite` database (`29183df`).

Desktop followed the same split: beta.19 adopted the unified item delta, beta.25 the three subagents, beta.33 became a client of Ollupi servers with browser tools registered as device tools, beta.36 separated the local runtime from the sandbox service, and beta.40 adopted the deployment database.

The third repository, `ollupi-sandbox-macos`, published its independent Seatbelt runner with managed workspaces in `71716f3` on Nov 30. Desktop may bundle and start it, but the runner also works as a standalone authenticated TLS service.

## Current boundary

As of 2026-12-04:

| Repository | Current point | Responsibility |
|---|---|---|
| `ollupi` | `v0.35.15` | Go engine/server, protocol, store, scheduling and sandbox-provider orchestration; also published as a Linux amd64/arm64 container |
| `ollupi-desktop` | `v0.8.19` | Electron client and local/remote orchestrator; starts a bundled engine and Mac runner as separate processes in local mode |
| `ollupi-sandbox-macos` | current `main` | Independent macOS Seatbelt runner with fixed jobs and provider-managed workspaces |

The built-in execution paths are the Mac runner and Cloudflare provider. Standalone engine deployments keep sandbox endpoints and credentials in `<home>/data/deployment.sqlite`; that file is permission-restricted but its tokens are not application-encrypted. Historical references to “no cloud provider”, one SQLite connection, eight subagent roles, or Desktop's Go sidecar describe an earlier milestone and are not the current architecture.
