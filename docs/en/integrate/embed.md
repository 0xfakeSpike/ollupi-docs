# Embed the engine

Ollupi can be embedded as a Go library at `github.com/0xfakeSpike/ollupi`. Use `host.New` to configure model dialing, tools and sandbox providers. Model providers themselves are persisted in the deployment catalog and can be set through `App.SetCatalog`. The sample linked below uses `server.New` to assemble authentication and the gateway. Use `ollupi serve` for a standalone deployment.

This page is for backend engineers who want to embed the engine in their own service: a minimal host that runs, and the things to handle before going live. Layering and assembly are on [engine architecture](/engine/architecture); slot scheduling and how a turn runs are on [execution model](/engine/execution).

```sh
go get github.com/0xfakeSpike/ollupi@v0.35.19
```

The engine uses SQLite's FTS5: build and test with `-tags sqlite_fts5` (or set `GOFLAGS=-tags=sqlite_fts5`). Without it, `store/sqlite/fts5.go` makes the build fail.

`Home` contains `data/store.sqlite`, the private `data/deployment.sqlite` configuration database and `attachments/`. The deployment database holds the model catalog; the standalone launcher also stores saved Cloudflare/Mac endpoints there. Runtime writes use one serialized writer and snapshot reads use four read-only connections. An embedded deployment must configure at least one `sandbox.Provider` and name its default provider; there is no built-in local sandbox.

Run the [Go quickstart](https://github.com/0xfakeSpike/ollupi/tree/v0.35.19/examples/quickstart) for an end-to-end example. The [full host setup guide in Chinese](/zh/integrate/embed) also covers startup checks and deployment settings.
