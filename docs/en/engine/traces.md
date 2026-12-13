# Execution traces

An execution trace is the full record a run leaves behind: what the model said and thought, which tools it called with which arguments and results, who approved what, and how many tokens it used. Ollupi does not write a separate copy for it: each session (thread) is already an append-only log, every step is written to the log before it runs, and the log, with the turns and items folded from it, is the trace. For the log's write rules and tables, see [Persistence and recovery](/engine/persistence).

`prompt_calls` references system, message and tool data deduplicated per thread in `prompt_segments`. Protect both the database and exports. `turn_snapshots` records commits and clean state, excluding dirty file contents. Use `find_conversations` and `read_conversation_trace` to inspect tool failures in another conversation.

Device-tool waits are recorded as `clientAsked` entries and surface as `waitingOnClient`. Model text is the important exception to durability while it streams: both reasoning and answer fragments use the single `item/delta` notification, distinguished by its `type` and guarded by an `offset` measured in UTF-16 code units (matching JavaScript string indexing). The complete item is committed at the end; failed, interrupted or superseded partial text is not retained.

[Full guide in Chinese](/zh/engine/traces)
