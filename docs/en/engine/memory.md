# Memory

Memory lets the agent remember a user's preferences, a project's decisions and verified facts across sessions. The `extract` package distils notes in the background from turns that have just ended, a session loads a snapshot before its first model call, and the model looks up the rest on demand with `memory_search`. Each user has two switches: memory (`memory`) decides whether memories are used and learned, and learning (`learn`) decides only whether they are learned.

The learning model is not a host-level model setting. The deployment catalog in `deployment.sqlite` defines the models the host serves, and each user selects one with `settings.learnModel`. The value must name a current catalog model; an empty value means "learn with no model." In that state the extractor still reads ended turns and advances its cursor, but it makes no model request and writes no model-derived changes. Existing memories can still be recalled and searched when `memory` is enabled.

::: info Full page in Chinese
This page is being translated. The complete version, with every detail and code reference, is [in Chinese](/zh/engine/memory).
:::

The full page covers:

- Why it is designed this way
- The two switches and the per-user learning-model selection
- Types and scopes
- Tables
- The distillation pipeline
- Protecting user edits
- Snapshots
- Search
- Retrying and skipping failures
- Limits and known issues

Current memories have two scopes: `global`, visible in every thread, and
`workspace`, visible with that workspace. Every current thread has a workspace;
omitting a project at thread creation selects an environment's scratch
workspace. The former `general` scope was a pre-scratch representation for
threads outside a workspace. Migration 0024 moved those memories into the
first environment's scratch workspace and removed `general` from the current
scope enum and table constraint.
