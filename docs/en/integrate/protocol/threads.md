# Sessions

A session (thread) is one continuous conversation. A client creates, lists, reads, renames, marks read, archives and deletes it with `thread/*`, and follows its changes with `thread/changed`. Turns and items are on [turns and items](/integrate/protocol/turns); connecting, authentication, the handshake and error codes on the [gateway protocol](/integrate/protocol); how to use `seq` to line up a page you read with the notifications that follow it on [writing a client](/integrate/client).

::: info Full page in Chinese
This page is being translated. The complete version, with every method, notification, type and real message, is [in Chinese](/zh/integrate/protocol/threads).
:::

The full page covers:

- Concepts and state, including `idle`, `active`, `waitingOnApproval`, `waitingOnUserInput`, and durable device-call state `waitingOnClient`; current subagent roles are `general-sub-agent`, `explore-sub-agent`, and `verify-sub-agent`
- Methods: `thread/start`, `thread/read` and `thread/resume`, `thread/list`, `thread/rename`, `thread/markRead`, `thread/updatePermissions`, `thread/archive`, `thread/delete`
- Notification: `thread/changed`
- Type: `ThreadRow`
- Errors and limits
- Code locations

Every current thread has both a `workspaceId` and an `environmentId`. If
`thread/start` omits `workspaceId`, Ollupi uses the scratch workspace owned by
the selected environment (or by the user's first environment when both IDs are
omitted). A GitHub repository project may be started in any environment owned
by the user; a scratch, hub, or legacy fixed-folder project can run only in its
saved environment. Omitting `environmentId` uses the workspace's saved import
environment when it has one, otherwise the user's first environment.

`thread/list` omits `workspaceId` to list all top-level threads or supplies a
real workspace ID to filter them. The empty-string filter is only a legacy
shape and matches no thread created by the current schema, where
`threads.workspace_id` is non-null.
