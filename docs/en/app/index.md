# Ollupi handbook

The quickest way to see how the runtime works is to create contention locally. With a Go toolchain, a few commands pit five simulated users against one pool.

## Start with the engine

| Question | Start here | Inspect |
|---|---|---|
| Can one user block everyone else? | [Local multi-user lab](/app/experiment) | Wait to first model request in two runs |
| What survives a crash? | [Recovery tests](/journal/takeover) | Open turns, repeated calls and stale writes |
| How do I host agents in Go? | [Embed the engine](/integrate/embed) | Submit a message and read back a completed turn via the feed |
| Can I run an independent service? | [Start a server](/operate/server) | Check sandbox, gateway and a real call in turn |

The lab includes simulated models and temporary workspaces. Live calls require a model and an execution environment. The Go quickstart in the repository uses a Cloudflare sandbox and requires credentials.

## Decide how to deploy

Set limits for model calls, conversations and background tasks using [capacity planning](/integrate/capacity). To distribute users across processes see [sharded deployment](/integrate/deploy) and [operations](/integrate/operations). For mutually untrusted users the host must also handle authentication, execution isolation and resource limits.

## Try an application

[Desktop and iOS](/app/clients) illustrate two applications. Start with a [Mac walkthrough](/app/desktop) to inspect files, review permissions and schedule a follow-up. Existing users can [look up a task](/reference/features).
