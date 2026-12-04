# Usage

Usage records the tokens that models consume: one row for each model reply, aggregated by day, workspace, provider, provider/model connection, or model into tables a client can chart. It is read with `usage/query`; there is no write method.

```jsonc
// Request: the last seven days, by day
{"jsonrpc":"2.0","id":9,"method":"usage/query","params":{
  "from":"2026-11-17T00:00:00Z","to":"2026-11-24T00:00:00Z",
  "groupBy":"day","offsetMinutes":480}}
// Result
{"jsonrpc":"2.0","id":9,"result":{"data":[
  {"key":"2026-11-20","calls":12,"inputTokens":184320,"cachedInputTokens":150210,
   "cacheWriteInputTokens":12900,"outputTokens":9320}
]}}
```

::: info Full page in Chinese
This page is being translated. The complete version, with every parameter, type and limit, is [in Chinese](/zh/integrate/protocol/usage).
:::

The full page covers:

- What a row is
- Why usage is not computed on the path that writes the log
- `usage/query`, including all five groupings: `day`, `workspace`, `provider`, `connection`, and `model`
- `UsageRow`, including `calls` and the optional `provider` discriminator used by provider/connection views
- What the totals include and leave out
- Errors and limits
- Code locations

Every newly recorded usage row has the current thread's non-empty workspace
ID, including scratch workspaces. A blank key in a `workspace` grouping can
only come from historical usage rows written before scratch workspaces were
introduced; deleting a thread does not delete those rows.
