# Overview

Ollupi is a pooled agent runtime made of three runtime components: the Go engine/server, the Desktop client and orchestrator, and an independent macOS runner. The engine accepts any number of sessions and schedules them within fixed session, model and tool limits; excess work waits in queues instead of starting unbounded processes.

| Component | Responsibility |
|---|---|
| [ollupi](https://github.com/0xfakeSpike/ollupi) | The engine schedules sessions, persists their state and serves the gateway. Run it as a server or embed it in Go. |
| [ollupi-desktop](https://github.com/0xfakeSpike/ollupi-desktop) | The macOS client connects to a remote engine or starts the engine and Mac runner locally as separate processes. Browser tools run on the client Mac. |
| [ollupi-sandbox-macos](https://github.com/0xfakeSpike/ollupi-sandbox-macos) | The Mac execution service accepts jobs from the engine over HTTP. It runs configured commands or manages project checkouts, files and terminals. |

These guides cover engine `v0.35.19` and Desktop `v0.8.23`. Sandbox providers connect the engine to a Mac runner, Cloudflare or a host-supplied execution environment.

## Where to start

| You want to | Start here |
|---|---|
| Use the desktop app | [Desktop app quickstart](/app/install) |
| Embed the engine in your service | [Embed the engine](/integrate/embed) |
| Run work on a Mac or in a remote sandbox | [Sandbox providers](/engine/sandbox), [Deployment](/integrate/deploy) |
| Understand how it works | [Core concepts](/intro/concepts), [Architecture](/engine/architecture), [Execution model](/engine/execution) |
| Build a client | [Client guide](/integrate/client), [Gateway protocol](/integrate/protocol) |
| Find a feature | [Feature index](/reference/features) |
| See performance data | [Benchmarks](/benchmarks/) |
| Evaluate pooling | [Why Ollupi](/intro/why) |
| Know what comes next | [Roadmap](/roadmap) |
