# Users and presence

The gateway separates the identity a connection acts as from the deployment operator privilege carried by its token. Every connection may read and rename its own user. Only an operator connection may list, create, or delete users, or rename another user.

## Users

| Method | Access | Parameters | Result |
|---|---|---|---|
| `user/read` | current user | none | `{user: UserRow}` |
| `user/update` | current user, or operator for any user | `id`, `name` | `{user: UserRow}` |
| `user/list` | operator | none | `{data: UserRow[], seq}` |
| `user/create` | operator | `name` | `{user: UserRow}` |
| `user/delete` | operator | `id` | `{}` |

`UserRow` is `{id, name}`. A name is trimmed and must contain 1–120 Unicode characters. Creating a user also creates their settings and first environment; a server deployment may additionally install its starter skills through the `Welcome` hook.

Deleting a user deletes their conversations, settings, memories, skills, environments, sandbox state, terminals, and attachments. It is refused for the user the operator connection currently acts as, the last user in the deployment, or a user with a queued or running turn. Cleanup happens after the database transaction, so an error may mean the user was deleted but some external sandbox or attachment data could not be removed.

`user/changed` carries `{user, seq}` after create or rename. An operator hears every user's changes; an ordinary connection hears only its own. Deletion has no `user/changed` notification, so an operator should refresh `user/list` after a successful delete.

For `ollupi serve`, a token is `<secret>.<profile>`. The gateway secret grants ordinary user rights; the separate operator secret grants operator rights while still acting as the named profile. Operator privilege therefore comes from the secret, not from a special user name.

## Presence

Presence is attention observed by a client, not process uptime. A client records stretches with:

```json
{"method":"presence/record","params":{"rows":[{
  "id":"window-42:17","threadId":"…","workspaceId":"…",
  "state":"seen","start":"2026-12-04T09:00:00Z","end":"2026-12-04T09:03:12Z"
}]}}
```

Each request accepts at most 50 rows. `state` is:

- `seen`: a thread was visible; `threadId` is required.
- `in_app`: the app was frontmost without a thread; `threadId` must be absent.
- `elsewhere`: the app was not frontmost; `threadId` must be absent.

`start` must be before `end`. Resending the same `id` may extend its end time but never moves the row, which makes retries safe.

`presence/summary` takes `from`, `to`, `groupBy`, and optional `offsetMinutes`. The range is half-open and clips stretches at its edges. `groupBy` is `thread`, `workspace`, `day`, or `app`; rows are `{key, seconds}`. Day keys use the caller's UTC offset. An app summary uses an empty key. Time spent in other applications is deliberately omitted, so the sum is a lower bound on attention.

## Errors and code

- Operator-only methods return `-32022 forbidden` to an ordinary connection.
- Missing users return `-32004`; invalid names or presence rows return `-32602`; a busy user returns `-32016` on deletion.
- The protocol types are in `gateway/protocol.go`, handlers in `gateway/owned.go`, user rules in `app/users.go`, and presence validation and aggregation in `app/presence.go` and `store/sqlite/presence.go`.
