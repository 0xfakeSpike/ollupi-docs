# Can one writer outpace a slow subscriber?

November 24, 2026 · SQLite, ordering and backpressure

User A changes a setting. A callback stalls. User B changes another setting. Can a reader see B’s change while A is stuck? Can B’s update return yet?

A new snapshot can see B’s commit. The caller still waits for notification. That distinction explains the trade-off between throughput, ordered events and what an update promises its caller.

## Three changes in one day

- [Publish in commit order](https://github.com/0xfakeSpike/ollupi/commit/c13cd1d8d57eeab67d91a1e1dab5ad6ee5cd8310). Launching an independent goroutine per commit risks reversing delivery even with a known commit order.
- [Use a read pool and a single writer](https://github.com/0xfakeSpike/ollupi/commit/00fd45a3dfed9db8551dd8c370395c48e5407dbd). Four read-only connections serve snapshots. Queued writes give one place control over commit order.
- [Queue writes and events separately](https://github.com/0xfakeSpike/ollupi/commit/d1211d18dffdbcc84a626365f8d27c55042aa8d7). Waiting for every callback inside the writer would let the slowest subscriber dictate the next commit.

## Three points in time

| Moment | Effect |
|---|---|
| Commit | The [writer](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/sqlite.go) assigns sequence numbers in the transaction. New snapshots can see committed changes. |
| Enqueue | The writer hands a batch to a [bounded queue](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/feed.go) and can process the next write. |
| Notification complete | One dispatcher delivers batches in order. Its completion callback wakes the waiting caller. |

B can commit while A is blocked. B’s notification stays behind A’s. Only successful writes with events follow this notification path. Scheduling, gateway delivery and memory extraction share this feed.

## Where the pressure goes

The queue holds 1,024 batches. It absorbs a short stall. A sustained slowdown eventually fills it and pushes back on the writer. A subscriber can wake its own worker. Waiting synchronously inside a callback for another event-producing write could leave it waiting on itself.

The [scheduler](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/schedule/schedule.go) needs just a one-element wake channel. Several signals can coalesce because the runnable set in the database determines which work exists.

## Test visibility before return

The [test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/feed_test.go) blocks A’s subscriber on a channel and updates B from another goroutine. It polls fresh snapshots until B’s change appears, then releases A. Waiting for the update call to return first would conflate the two moments. Run in the engine repository at v0.35.39.

```sh
go test -tags sqlite_fts5 ./store/sqlite -count=1 -v \
  -run '^(TestCommitsGoOnWhileAListenerIsSlow|TestCommitsAreToldInTheOrderOfTheirSeq|TestReadsGoOnWhileAWriteIsOpen)$'
```
