# Can a former shard owner still write?

November 5 to December 5, 2026 · Leases and fencing

Process A stalls long enough to lose its lease. Standby B takes over. A wakes up. Both have database connections. Even if all new traffic reaches B, A may still have a pending result to commit.

## Check ownership twice

[November 5 introduced leases](https://github.com/0xfakeSpike/ollupi/commit/0e7688f90466dbae6cfd6c02ca4b3005d4199332), [November 12 extended fencing to every shard write](https://github.com/0xfakeSpike/ollupi/commit/f30491502314799079d7ff7a585a11046fe9df8a) and [November 17 moved lease decisions to the catalog clock](https://github.com/0xfakeSpike/ollupi/commit/8874aa24a21a16974599aa0879d129842ed3ea98). Each addresses a different failure window.

1. The [shard member](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/shard/shard.go) acquires a lease and a monotonically increasing `epoch`. Renewal ticks every third of the lease period. Repeated failures past a local safety deadline cancel service.
2. A new holder calls `Fence` before serving. Once B advances the stored epoch from 7 to 8, A cannot lower it to 7.
3. The [store](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/sqlite.go) checks the database epoch against the local epoch inside the write transaction. A stale write gets `ErrShardLost`.

Checking only at request arrival would leave a gap before commit in which ownership could change. Fencing ends at the database boundary. An external request sent earlier still needs [cutoff handling](/journal/recovery).

## The cost of takeover

For v0.35.19, [direct restart](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/crash.txt) used 500 sessions and 30 kills, with a 29 ms median restart. [Standby takeover](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/crash-lease.txt) used a 1,500 ms lease, 400 sessions and eight kills, with a 1,427 ms median. The standby may wait for expiry. Different workloads prevent attribution of the entire gap to the lease.

In the [same-machine scaling run](https://github.com/0xfakeSpike/ollupi/blob/6a9c074e127139bbe4fe27f6d122465dda15359d/bench/results/v0.35.19/shards.txt), 4,096 routed sessions completed 93.5, 108.6 and 120.1 turns/s on one, two and four shards. One run per setting, eight-core Apple M1, 16 GiB, simulated models and tools. Shards still compete for machine resources. Multi-host scaling remains unmeasured. A standby needs access to the database and attachments. A lease does not replicate either.

## Reproduce a rejected stale write

[Catalog tests](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/catalog/catalog_test.go) check exclusivity and placement. A [store test](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/store/sqlite/sqlite_test.go) exercises two holders. [Workload tests](https://github.com/0xfakeSpike/ollupi/blob/v0.35.39/bench/bench_test.go) cover crashes and routed shard paths. Run in the engine repository at v0.35.39.

```sh
go test -tags sqlite_fts5 ./catalog ./store/sqlite ./bench -count=1 -v \
  -run '^(TestOneProcessHoldsAShard|TestNewUsersAvoidABusyShard|TestALaterHolderFencesTheOneBefore|TestCrash|TestShards)$'
```

[Shard diagram](/engine/sharding) · [Deployment constraints](/integrate/deploy)
