# Did that message get through?

December 12, 2026 · Desktop and engine

The server saves a message and its acknowledgement gets lost. On screen this looks just like a request that never arrived. Resending risks extra work. Giving up risks losing it.

## Give the click an identity

Creating a conversation, setting approvals and submitting a message separately leaves two gaps for a disconnect. The [engine change](https://github.com/0xfakeSpike/ollupi/commit/2d5df139e873afb7b0824b956d47f7839d035d66) commits the settings and first input together. Desktop generates a conversation UUID before submission. A retry carries the same value so the server can recognize a completed creation.

Why not deduplicate text? Someone can deliberately ask “check again” twice. The identity belongs to a single click. Further submissions in an existing conversation carry their own request IDs.

## When to retry

The day before, [keeping the loaded timeline during a disconnect](https://github.com/0xfakeSpike/ollupi-desktop/commit/8417e2b982be1894cc165d935bb4b5ca0b52a172) preserved visibility. Then [Desktop added a bounded retry](https://github.com/0xfakeSpike/ollupi-desktop/commit/6ead416ab969c473b97fb32d5d487ed1c8e79b92). Only a closed connection or timeout starts a short wait. A single retry requires the same backend and a matching protocol digest. Switching servers leaves the old request behind.

The [submit function](https://github.com/0xfakeSpike/ollupi-desktop/blob/v0.8.52/apps/desktop/src/renderer/src/domains/conversation.ts) keeps these conditions together. When they fail, the user still needs to inspect the original conversation. Clicking Send again creates a new operation. Losing power during tool execution creates [a different uncertainty](/journal/recovery).

## Submit twice on purpose

The [gateway regression test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/gateway_test.go) checks three reads.

| Input | Stored state |
|---|---|
| Blank first message | No readable conversation |
| Valid first message twice with one UUID | One turn, one item |
| Additional input twice with one request ID | Two items in total |

These assertions verify server deduplication. The Desktop reconnect conditions are visible in the implementation linked above.

Run in the engine checkout at `v0.35.39`.

```sh
go test -tags sqlite_fts5 ./gateway -count=1 -run '^(TestAtomicFirstMessageAndRetry)$' -v
```

[Back to the timeline](/journal/)
