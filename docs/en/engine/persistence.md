# Persistence and recovery

Each session is stored as an append-only log: records are never changed once written, and turns, items, what the session is waiting on and whether it can run are folded from the log. User and runtime state live in `data/store.sqlite`; model providers and their credentials live in the attached, mode-`0600` `data/deployment.sqlite`. The standalone launcher also keeps saved Cloudflare/Mac endpoint credentials in that private deployment database, outside the conversation feed. Catalog revisions keep model-catalog reads across the two WAL databases coherent.

Writes pass through one serialized writer connection. Snapshot reads use a separate read-only pool of four connections, so ordinary reads do not queue behind the in-process writer. After a commit, a bounded feed queue sends events through one dispatcher in commit order. Subscriber callbacks run serially on that dispatcher and must still return quickly. Every executable step is recorded before it runs; after a restart, the scheduler reads durable state and marks a call that had already started as stranded instead of silently replaying it. For scheduling, see [Execution model](/engine/execution).

::: info Full page in Chinese
This page is being translated. The complete version, with every detail and code reference, is [in Chinese](/zh/engine/persistence).
:::

The full page covers:

- Why it is designed this way
- The conversation log
- Items
- One write path
- Background calls
- The feed and `seq`
- Write before run
- Crash recovery
- SQLite configuration
- The attached deployment database and catalog revision
- Serialized writes, read-only snapshots and feed dispatch
- Tables and relations
- Usage and to-dos
- Migrations
- Attachment storage
- Limits and known issues
