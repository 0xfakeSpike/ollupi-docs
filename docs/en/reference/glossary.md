# Glossary

This is the authoritative page for the site's terms. Identifiers and component boundaries were checked against engine `v0.35.14`, Desktop `v0.8.17`, and the current macOS runner on 2026-12-04. The [Chinese glossary](/zh/reference/glossary) carries additional code identifiers.

## Execution and content

- **Thread / session** — One conversation and the unit to which the append-only log, scheduling and persistence belong.
- **Turn** — One task given to an agent by a user message, scheduled job or parent agent; it may call the model and tools multiple times.
- **Item** — One folded step in a turn and the unit displayed on the timeline: a message, reasoning, tool call, report, compaction, memory, notice or error.
- **Entry** — One immutable record appended to a thread's log. Turns, items, waits and status are folded from entries.
- **`item/changed`** — A protocol notification carrying the complete persisted item row.
- **`item/delta`** — The one streaming notification for both `agentMessage` and `reasoning` text. It names the item and carries the delta plus its offset.
- **Slot** — One admission unit in the session pool. Waiting turns release their slot.
- **Background tool** — A tool call scheduled in the separate tool pool whose report returns to the turn that launched it.
- **Role** — The instructions, tools and limits selected for a turn. Main has full and compact roles; the hub has its own role.
- **Subagent** — An ordinary child thread launched by a parent. Current roles are **general** (may act and write), **explore** (read-only evidence gathering) and **verify** (read-only acceptance checks). Subagents cannot launch subagents.
- **Feed** — The committed event stream consumed by the scheduler, gateway and memory extraction. Events from one commit share a sequence number.

## Execution places and safety

- **Environment** — One sandbox created by one provider for a user. It owns a scratch workspace; a thread keeps the environment chosen at creation.
- **Workspace** — The scope for files, instructions, providers, permissions and memory. Scratch, hub and legacy fixed-folder workspaces belong to one environment; a repository project can have a managed checkout in any environment owned by the user.
- **Sandbox provider** — A deployment's implementation that creates, reopens and removes an environment's sandbox. Built-ins include Mac runner providers and Cloudflare.
- **Box** — The command, file, network and terminal surface presented by one environment to engine tools.
- **Mac runner** — The independent `ollupi-sandbox-macos` service. Its fixed-jobs contract and managed-workspace contract are separate provider modes.
- **Cloudflare provider** — A provider that creates or resumes one Cloudflare sandbox per environment, rooted at `/workspace` unless configured otherwise.
- **Full access** — A request to remove the provider's inner restriction, not necessarily every outer boundary. A local Seatbelt box can lift Seatbelt, Cloudflare still remains inside its container, a fixed-jobs Mac provider refuses it, and a managed Mac workspace reports whether it can escalate.
- **Approval policy / rule / layer** — The default decision and stacked allow, escalate, ask or deny rules used before a tool executes.

## Storage and deployment

- **Store** — SQLite state for one shard. Current reads use a four-connection read pool; all writes enter one serialized queue, and committed events are then published in order.
- **Shard** — One store containing many users, protected by a lease so only one member writes it at a time.
- **Catalog / router** — Deployment-level placement and routing that find the shard holding a user.
- **Host / server** — The Go assembly that opens the store, models and tools and runs scheduling, extraction, cron and the JSON-RPC gateway. `ollupi serve` is the standalone command.
- **Gateway** — JSON-RPC 2.0 over WebSocket, the engine's client interface.
- **Connection** — One selectable `<provider>/<model>` entry from the deployment catalog. The catalog supplies its API, base URL, key, concurrency and limits; each user selects defaults through `settings.model` and `settings.learnModel`. An embedding host may optionally override the client with `ClientFor`.
- **`deployment.sqlite`** — Standalone deployment settings under `<home>/data/`, including the shared model-provider catalog and sandbox endpoints, roots and tokens. The file is permission-restricted; key and token values are plaintext in SQLite.
- **Linux image** — `ghcr.io/0xfakespike/ollupi:<version>` for amd64 and arm64. It contains the engine/server, not a sandbox backend.

## Desktop

- **Desktop** — The Electron client and orchestrator. It connects to Ollupi servers rather than implementing engine state itself.
- **Local runtime** — The bundled Ollupi engine process Desktop starts for “Start on this Mac”.
- **Local sandbox service** — The separate bundled Mac runner process Desktop starts beside the local runtime.
- **Device tool** — A capability, such as the built-in browser, that a connected Desktop advertises and executes for its user through the engine protocol.
- **Sidecar / `ollupid`** — A historical name for Desktop's former embedded Go backend. It is not the current architecture.

## Related pages

- [Core concepts](/intro/concepts)
- [Execution model](/engine/execution)
- [Sandbox providers](/engine/sandbox)
- [Feature list](/reference/features)
