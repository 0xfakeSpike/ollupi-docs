# Writing a client

How to write a correct gateway client: connect, reconnect, keep local state consistent, answer approvals and questions, run declared device tools and transfer attachments. The methods, notifications and error codes on the wire are on the [gateway protocol](/integrate/protocol) page and the fields of each type on the [protocol type index](/integrate/protocol-types).

Both answer and reasoning streams use `item/delta`. Use `type` to select the temporary item and `offset` to reject gaps or duplicates; the final `item/changed` replaces the temporary text. Thread status also includes `waitingOnClient` while a client/device tool waits for `clientTool/describe` or `clientTool/result`. A device declares providers during `initialize` and polls `clientTool/list`; it may read approved environment files through `clientTool/readFile`.

Upload local files with an authenticated `POST /uploads` using the file body, `Content-Disposition` and `Content-Type`. Put the returned id in a turn input as `{type: "upload", uploadId}`. Use `{type: "workspaceFile", workspaceId, path}` for a sandbox file, and fetch committed content with authenticated `GET /attachments/{thread}/{attachment}`. GitHub workspaces are independent of environments; `thread/start` selects the environment whose managed checkout the thread uses.

The desktop app is a ready-made reference implementation: `packages/client` is the typed connection, `packages/core/src/timeline.ts` merges notifications into local state, and `apps/desktop/src/renderer/src/gateway/session.ts` manages connecting and reconnecting. "The desktop app's approach" on the full page always means these files.

::: info Full page in Chinese
This page is being translated. The complete version is [in Chinese](/zh/integrate/client).
:::

The full page covers:

- A minimal client
- Connecting: authentication and handshake, close codes, reconnecting
- Local state: notifications before replies, aligning with `seq`, replacing rows, deltas, pagination and `seq`, subagents, session status
- Device tools and `waitingOnClient`
- HTTP uploads and attachment downloads
- Approvals and questions
- Sending, steering, queueing and interrupting
- Version compatibility, including generating types from the contract
- Common mistakes
- Code locations
