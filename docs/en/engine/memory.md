# How memory reaches the next answer

Check four things when a remembered fact is missing. Was learning enabled? Was the turn processed? Is the note visible here? Did this request include it?

## Settings and scope

Turning off `memory` disables learning and recall while preserving stored notes. With memory on and `learn` off, existing notes remain available. Learning also requires a usable catalog model in `learnModel`. Skipped work is not automatically replayed. Global notes belong to the profile. Workspace notes follow a project across checkouts. Each environment has a distinct scratch scope.

## Evidence and review

`extract.Extractor` enqueues ended turns by profile, up to 256 at a time, including archived conversations. The cursor records enqueue progress. Jobs reference evidence and carry retry and slice progress. The extraction budget is the smaller of model input and 24,000 tokens and must reach 8,192. About two thirds are available for the first evidence slice.

A normal pass proposes notes from evidence, then reviews candidates against sources and related notes. An audit can go directly to review. Foreground model work takes priority. Busy interruptions retry after about two seconds without counting as failures. Changes and queue progress commit together.

## User edits

Manual edits are protected. The commit checks update times again. Forgetting clears text and retains sources to block recreation from the same evidence. Review sensitive details before moving a note to global scope.

## Recall

New user input and checkpoints trigger ranking against the latest request. Identical selections reuse the previous snapshot. Inspect `memoryContext` to see what the model received. Budget is 2% of input, bounded to 256–3,200 tokens. Profile preferences get at most 400 tokens and one fifth of that budget. A matching workspace topic shadows its global counterpart. Use `memory_search` for additional active notes.

## Retries

Poll [memory/status](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/gateway/protocol.go) for `pendingTurns` and `active`. Inspect `lastFailure`, `attempts` and `nextAttempt` for the earliest retry. Backoff doubles from one minute to one hour. The tenth failure increments `skipped` and sets `lastSkip`. Other ready jobs can proceed. See `memory/state.go`, `memory/recall.go`, `extract/extract.go` and `run/model.go`.
