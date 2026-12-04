# Overview

Ollupi is a pooled agent runtime made of three runtime components: the Go engine/server, the Desktop client and orchestrator, and an independent macOS runner. The engine accepts any number of sessions and schedules them within fixed session, model and tool limits; excess work waits in queues instead of starting unbounded processes.

| | ollupi | ollupi-desktop | ollupi-sandbox-macos |
|---|---|---|---|
| What | Go engine, embeddable library and `ollupi serve` server | Electron client and local/remote runtime orchestrator | Authenticated macOS Seatbelt runner |
| For | Single-user or multi-user deployments | People operating Ollupi from a Mac | Running engine work on a Mac, bundled or standalone |
| Shape | One process hosts the users and sessions of one shard | Connects to a local or remote engine; starts bundled local services when requested | One service exposes fixed-root jobs and managed workspaces |
| Interface | JSON-RPC 2.0 over WebSocket | Desktop UI plus device-provided tools | HTTP/WebSocket runner contract used by the engine's Mac providers |
| Repository | [0xfakeSpike/ollupi](https://github.com/0xfakeSpike/ollupi) | [0xfakeSpike/ollupi-desktop](https://github.com/0xfakeSpike/ollupi-desktop) | [0xfakeSpike/ollupi-sandbox-macos](https://github.com/0xfakeSpike/ollupi-sandbox-macos) |

This documentation snapshot tracks engine `v0.35.14` and Desktop `v0.8.17`.

Why the engine is built this way is on [Why Ollupi](/intro/why).

![Ollupi architecture](/images/architecture.svg)

## How the three relate

- The engine owns sessions, scheduling, persistence, tools, permissions, sandbox-provider orchestration, memory, scheduled tasks, search and the protocol. It can run directly, in the published Linux container, or inside another Go host.
- Desktop is a client and orchestrator. It connects to an Ollupi server. In local mode it starts the bundled engine and Mac runner as separate processes; in remote mode it connects to the chosen server. Browser capabilities are offered to the engine as device tools.
- The Mac runner owns macOS command and file execution. It supports a fixed jobs root and provider-managed workspaces, protects non-loopback deployments with token authentication and TLS, and can run independently from Desktop.
- Desktop and other clients talk to the engine through the protocol, with types generated from the engine's protocol schema. The engine talks to execution backends through sandbox providers: local Mac runner, remote Mac runner, Cloudflare, or a host-supplied provider.

The rule is that logic lives in the layer that owns it. What the engine can do, the app does not do again.

## Where to start

| You want to | Start here |
|---|---|
| Use the desktop app | [Desktop app quickstart](/app/install) |
| Embed the engine in your service | [Embed the engine](/integrate/embed), [Gateway protocol](/integrate/protocol) |
| Run work on a Mac or in a remote sandbox | [Sandbox providers](/engine/sandbox), [Deployment](/integrate/deploy) |
| Understand how it works | [Core concepts](/intro/concepts), [Architecture](/engine/architecture), [Execution model](/engine/execution) |
| See performance data | [Benchmarks](/benchmarks/) |
| Know why it is designed this way | [Design decisions](/reference/decisions), [History](/reference/history), [Articles](/articles/) |
| Know what comes next | [Roadmap](/roadmap) |

## Languages

The site is written in English and Chinese. Pages are being translated into English one by one; an English page that is not finished yet says so at the top and links to the complete Chinese version.
