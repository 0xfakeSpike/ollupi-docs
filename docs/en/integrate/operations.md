# Operations

Day-to-day operation of the engine once it is live: shutdown, backup, upgrade, observation and troubleshooting. Back up `store.sqlite`, `deployment.sqlite` and `attachments/` as one deployment state; `deployment.sqlite` contains plaintext model keys and saved sandbox endpoint tokens and must remain a private mode-`0600` file.

The engine has no metrics endpoint and intentionally sparse logs, but it is not log-free: catalog reload failures and stale-upload cleanup failures use the process's default `slog` logger. Hosts must also record returned errors. The store feed is dispatched from its own serial goroutine after commit; callbacks must be fast because one slow callback delays later events, but they do not execute on the transaction's goroutine. Wrap `host.Config.Dial` (and `ClientFor` when used) to time model calls.

::: info Full page in Chinese
This page is being translated. The complete version is [in Chinese](/zh/integrate/operations).
:::

The full page covers:

- Shutdown, backup and upgrades, including upgrading a shard that has a standby
- Sparse `slog` records, returned errors and durable turn errors
- Monitoring: counting from the store's feed, timing model calls, and read-only queries on the shard database and the catalog
- Troubleshooting: what each error and refused handshake means and what to do
- Code locations
