# Memory

Long-term memories are notes the engine distills from turns that have ended; a running session loads the part that fits. A client uses `memory/*` to see and edit them, and follows sequenced `memory/changed` notifications. Extraction runs only while `memory` and `learn` are enabled and the user-selected `learnModel` names a connection in the deployment catalog; an empty selection advances past turns without generating memories.

::: info Full page in Chinese
This page is being translated. The complete version, with every method, notification, type and real message, is [in Chinese](/zh/integrate/protocol/memory).
:::

The full page covers:

- Concepts and state: scopes, statuses, user edits, and what decides extraction and loading
- Memory in a turn: the `memoryContext` item; all current agent roles can load it when the user's memory switch is enabled
- Typical flows
- Methods: `memory/list`, `memory/status`, `memory/update`, `memory/move`, `memory/forget`
- Notification: `memory/changed`, including `seq`; `memory/list` returns the matching snapshot `seq`
- Types: `MemoryRow`, `MemorySource`, `MemoryReference`, `MemoryStatus`, parameter types
- Errors and limits
- Code locations

The current `Scope` enum contains `global` and `workspace`. A workspace scope
requires `workspaceId`; a global scope forbids it and carries the
`originWorkspaceId` needed by `memory/move` to return it to its source
workspace. Every current thread has a workspace, including an environment's
scratch workspace. The legacy `general` scope was migrated to the first
environment's scratch workspace by migration 0024 and is no longer accepted by
`memory/list` or emitted in `MemoryRow`.
