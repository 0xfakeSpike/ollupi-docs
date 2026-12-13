# Multi-user deployment

For a single always-on machine, start with [one server](/operate/server). This page covers custom routing, placement and failover.

How to deploy the engine as a service of several processes and several shards: how many shard processes, routing layers and catalogs to run, how users are placed on shards, and how a standby process takes over when a process dies. The details of the mechanism (leases, epoch fencing, the placement algorithm) are on [shards and leases](/engine/sharding).

The complete shard example, lease timing and takeover sequence are also
available [in Chinese](/zh/integrate/deploy). The sandbox and container
configuration below describes the current standalone server and also applies
to each shard process that embeds the same providers.

## A deployment needs an external sandbox

Ollupi stores conversations and schedules work, but command and file tools run
through a `sandbox.Provider`. A standalone `ollupi serve` process must find at
least one provider before it starts:

| Provider ID | Configuration source | Execution boundary |
| --- | --- | --- |
| `cloudflare` | Saved `cloudflare` row in `<home>/data/deployment.sqlite` | One remote sandbox per Ollupi environment |
| `mac` | Saved `mac` row, or an explicit Mac runner URL and token | Independent `ollupi-sandbox-macos` process |

With one provider, `ollupi serve` selects it automatically. With both, pass
`--default-sandbox cloudflare` or `--default-sandbox mac`; otherwise startup
fails rather than silently assigning new profiles to the wrong service.

The `sandbox_endpoints` table stores each driver, URL, token and optional root
path. Tokens are plaintext. The data directory must remain private (`0700`)
and `deployment.sqlite` must remain a regular file with mode `0600`. The same
database also stores the deployment-wide model catalog and API keys, so it is
part of the deployment backup, not a public config file.

### Cloudflare bridge

Standalone `ollupi serve` loads the bridge from the saved `cloudflare` row.
Save the URL, bearer token and optional base directory with Desktop's
**Settings → Environments → Sandbox service**, then place the resulting
`data/deployment.sqlite` in the server's Ollupi home with its private mode
preserved. The default sandbox root is `/workspace`; a saved `root_path` or
`--cloudflare-root` may select a directory below `/workspace`.

The standalone command does not read the obsolete `SANDBOX_API_URL` or
`SANDBOX_API_KEY` variables. An application that embeds Ollupi may still read
its own variables and construct `cloudflare.Provider` directly, as the shard
example on the Chinese page does.

The provider creates one bridge sandbox for each Ollupi environment and keeps
its ID in environment state. Restarting a shard reconnects to that ID; deleting
the environment deletes the bridge sandbox. The bridge is the command and file
isolation boundary.

### Independent Mac runner

Run `ollupi-sandbox-macos` on a non-root macOS service account. Its token must
be 64 lowercase hexadecimal characters (`openssl rand -hex 32`). A runner
outside the Ollupi host must serve HTTPS itself. Its certificate SAN must match
the endpoint hostname, and the Ollupi host or container must trust the issuing
CA. The engine accepts plain HTTP only for loopback and does not follow
redirects.

Configure the first start with:

```sh
OLLUPI_MAC_SANDBOX_URL=https://mac-mini.lan:59191
OLLUPI_MAC_SANDBOX_TOKEN=<64-lowercase-hex-characters>
OLLUPI_MAC_SANDBOX_MODE=workspace
```

`workspace` mode requires `"manageWorkspaces": true` in the runner's JSON and
supports per-profile environments, files, commands and GitHub checkouts. If
`OLLUPI_MAC_SANDBOX_MODE` is omitted, Ollupi registers the limited configured-
jobs driver instead.

An explicit URL is used for that start and, by default, saved as the `mac` row.
Later starts may omit all Mac variables and load the whole saved row. A token or
mode without a URL does not partially override saved settings. Set
`OLLUPI_MAC_SANDBOX_EPHEMERAL=1` only when the endpoint should not replace the
saved row; Desktop uses it for the loopback runner it owns.

## Linux container image

Tagged releases publish `ghcr.io/0xfakespike/ollupi:<version>` for Linux
`amd64` and `arm64`, plus matching offline `.docker.tar.gz` archives. The image
runs as UID/GID `10001:10001`, uses `/var/lib/ollupi` as `OLLUPI_HOME`, exposes
7777, and contains the engine only. Commands and files still run in the saved
Cloudflare sandbox or an external Mac runner.

Prepare a private environment file with different gateway and operator tokens,
then run the already pulled or loaded image:

```sh
docker volume create ollupi-data
docker run -d --name ollupi --restart unless-stopped \
  --publish 127.0.0.1:7777:7777 \
  --volume ollupi-data:/var/lib/ollupi \
  --env-file ./ollupi.env \
  --pull never ghcr.io/0xfakespike/ollupi:<version>
```

The volume must already contain a usable Cloudflare row, or `ollupi.env` must
provide a reachable Mac runner on first start. For a bind mount, give UID/GID
`10001:10001` read/write access while preserving the private database mode. If
a Mac runner uses a private CA, make that CA available to the container's Go
trust store; disabling TLS verification is not supported.

Keep the published port on loopback and use an HTTPS/WebSocket reverse proxy or
an SSH tunnel. If the gateway itself listens beyond loopback, configure its
allowed Host and Origin values and TLS separately. Gateway TLS does not secure
the independent Mac runner connection; each endpoint has its own TLS boundary.

## Shards and provider configuration

The three deployment roles are:

- shard processes, with one lease holder per shard and optional standbys;
- a stateless routing layer (`router.Router` or `router/extproc` behind a load
  balancer);
- one shared `catalog.Catalog` implementation for placement and leases.

A standby must open the same shard data as its holder, and every router and
shard process must share the same catalog. Provider configuration must also be
equivalent for holder and standby. For Cloudflare, restored environment state
contains the remote sandbox IDs. For a Mac runner, both processes must resolve
the same endpoint and trust the same certificate.

The current repository provides the shard, router, catalog and provider
components, plus a runnable single-machine example on the Chinese page. It does
not provide a turnkey multi-host orchestrator or a published multi-shard
Compose/Kubernetes topology. Capacity and takeover behavior therefore still
need validation in the topology you deploy.
