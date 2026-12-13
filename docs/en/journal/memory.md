# A memory worth keeping

December 12, 2026 · Background learning and recall

“Usually answer in Chinese” and “write release notes in English for this project” can both be true. The important questions are **which note reaches the next request and who can change it after a correction**.

## Review a candidate against its evidence

[This change](https://github.com/0xfakeSpike/ollupi/commit/340aa6c1111bfd2de7868a53b5985aa3a47fe0a9) splits ordinary learning into stages. Extract candidates from a finished exchange. Stop if there are none. Otherwise review them against the original evidence and related notes. “Write this in English today” may be temporary. Review still has access to that context.

Review can still make mistakes and adds model calls. Learning yields to busy foreground work. A failed job backs off independently so other conversations can proceed. The pending turn count measures progress and cannot predict the bill.

## A late result meets a manual edit

1. Review starts with an old note.
2. The user edits it to say “English only for release notes addressed to overseas customers.”
3. The background result proposes an update based on older evidence.

Checking the timestamp and manual edit flag at commit protects step two. Forgetting retains provenance so the same evidence cannot simply recreate the note. That protection costs some retained source information. [Memory lifecycle](/engine/memory)

## Reserve a little space for preferences

Selection follows the latest user request. A matching project note can supersede a global note on the same topic. Stable preferences get at most 400 tokens and at most one fifth of the memory budget. A long tool response does not immediately redirect selection.

When a preference seems missing, check [Memory](/app/automation), then inspect the turn’s snapshot. A saved note may have missed selection.

## Verify selection and queue progress

The [recall test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/memory/memory_test.go) checks that current intent and stable preferences coexist. The [queue test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/extract/extract_test.go) checks that one retry leaves other conversations free to advance. Neither measures a model’s accuracy at extracting facts.

Run in the engine checkout at `v0.35.39`.

```sh
go test -tags sqlite_fts5 ./memory ./extract -count=1 -run '^(TestRecallPrefersTheCurrentRequestAndKeepsStablePreferences|TestRetryDoesNotBlockAnotherConversation)$' -v
```

[Back to the timeline](/journal/)
