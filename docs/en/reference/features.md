# Feature list

This page is a current cross-component snapshot, checked on 2026-12-04 against engine `v0.35.18`, Desktop `v0.8.22`, and the macOS runner's current `main`. The [Chinese feature list](/zh/reference/features) gives the full UI-level inventory.

## Engine and server

- Pooled execution: per-thread turn queues, 32 session slots by default, per-user limits, per-model connection limits, and a separate bounded pool for background-capable tools.
- Durable runs: each thread is an append-only conversation log; actions are written before execution, folded into turns/items, and resumed or marked interrupted after restart.
- Ordered SQLite concurrency: four read connections serve queries; one write queue serializes transactions; committed events are published in sequence order.
- Unified timeline protocol: `item/changed` carries a complete persisted item; `item/delta` carries offset-aware streaming text for both `agentMessage` and `reasoning`.
- Multi-user shards, leases, routing, operator-managed profiles and model catalog, per-user settings, memory, skills, MCP servers, scheduled jobs and usage accounting.
- Three subagents: **general** may act and modify files; **explore** gathers read-only evidence; **verify** runs read-only acceptance checks and fixes nothing.
- The Super Agent coordinates project threads and nested todos. New Task and Command-N open its draft. Planning works before a workspace folder is created.
- JSON-RPC 2.0 over WebSocket, with generated protocol schema, connection pacing, reconnect policy, device tools and HTTP attachment/workspace file routes.

## Workspaces and execution

- Every thread runs in one environment backed by one `sandbox.Provider`; every environment owns a scratch workspace, while a GitHub project workspace can resolve a separate managed checkout in each environment where it is used.
- Built-in Mac providers use the independent runner in either fixed-jobs mode or managed-workspace mode. Managed workspaces support files, commands, streams, terminals and provider-managed GitHub checkouts.
- The built-in Cloudflare provider creates or resumes one remote sandbox per environment, rooted at `/workspace` by default.
- Hosts may register other providers through the same interface. Full-access behavior is provider-specific and never implies crossing an outer VM/container boundary.
- Workspace file browsing, changes/diffs, staging, commit, terminals, instructions and layered tool permissions work through the environment's Box rather than the engine host filesystem.

## Desktop

- Electron client for local or remote Ollupi servers. It does not embed engine state in a Go sidecar.
- “Start on this Mac” starts two separate bundled processes: the Ollupi engine on loopback and the Mac runner on loopback. Remote mode connects to a selected `wss://` server (`ws://` is accepted only on loopback).
- The built-in Chromium browser is a device capability: Desktop advertises its tools, executes calls on this Mac and returns results through the engine protocol.
- Thread/workspace navigation, streamed timeline, approvals and structured questions, files, Git, terminal, plans, context, todos, memory, schedules, skills, models, usage and multi-profile operation.

## Distribution and deployment

- Desktop ships as an Apple-silicon macOS application with in-app GitHub release updates.
- The engine runs as `ollupi serve` or as `ghcr.io/0xfakespike/ollupi:<version>` on Linux amd64/arm64. The image runs non-root and contains the engine only; a sandbox provider remains external.
- `ollupi-sandbox-macos` runs bundled by Desktop or as a standalone service. It requires a 32-byte lowercase hexadecimal token; HTTP is accepted only on loopback and non-loopback listeners require TLS.
- Standalone server sandbox endpoints, roots and tokens are stored in `<home>/data/deployment.sqlite`. The data directory and database are permission-restricted, but the token values are plaintext.

## Security boundaries

- Layered deployment, user, workspace, thread and role policy with allow, escalate, ask and deny rules.
- macOS Seatbelt profiles for restricted runner commands, credential-path exclusions, network allowlists/proxying, frozen approvals and post-command process cleanup.
- Gateway and runner tokens are separate secrets. TLS protects non-loopback engine and runner traffic; a Cloudflare Access credential is separate again when a bridge is protected by Access.
- Redaction can replace sensitive values before model calls and restore them before recording or tool use.
