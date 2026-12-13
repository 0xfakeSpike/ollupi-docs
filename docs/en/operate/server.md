# Run an always-on server

Use this setup to keep tasks running after Desktop exits. For local use, [Desktop bundles both services](/app/install). First verify a single Mac, then add remote access or supervision.

## 1. Check the execution environment

Start an independent runner using the [Mac runner configuration](https://github.com/0xfakeSpike/ollupi-desktop/blob/main/docs/remote-mac-mini.md). Enable `manageWorkspaces`, listen on loopback port 59191 and deny reads of this example’s `~/.ollupi-server/data`. Keep workspaces outside the data directory. Stop any Desktop-managed runner using the same port.

Set `OLLUPI_SANDBOX_TOKEN` in the engine shell to the runner’s secret. Expect HTTP 200 below. Resolve runner errors before continuing. For Cloudflare see [provider configuration](/integrate/deploy).

```bash
curl -i -H "Authorization: Bearer $OLLUPI_SANDBOX_TOKEN" http://127.0.0.1:59191/health
```

## 2. Start the gateway

Install Go, a C compiler and OpenSSL. Put the Go binary install directory on PATH. The following uses a dedicated home and two random secrets. **Before running the last line**, save both secrets in a private credential manager. Reuse them on restart. Regenerating them invalidates saved connections.

```bash
go install -tags sqlite_fts5 github.com/0xfakeSpike/ollupi/cmd/ollupi@v0.35.39
export OLLUPI_MAC_SANDBOX_URL=http://127.0.0.1:59191
export OLLUPI_MAC_SANDBOX_MODE=workspace
export OLLUPI_MAC_SANDBOX_TOKEN="${OLLUPI_SANDBOX_TOKEN:?Set the runner token}"
export OLLUPI_GATEWAY_TOKEN="$(openssl rand -hex 32)"
export OLLUPI_OPERATOR_TOKEN="$(openssl rand -hex 32)"
ollupi serve --home "$HOME/.ollupi-server" --listen 127.0.0.1:7777 --allow-origin ollupi
```

Look for the address and profile list. Leave the process running. In another terminal run `curl -i http://127.0.0.1:7777/healthz`. HTTP 200 checks only the gateway. With multiple providers, add `--default-sandbox mac`.

## 3. Verify a turn from Desktop

1. On a different client machine, run `ssh -N -L 7777:127.0.0.1:7777 user@server` with your login and host. Keep the tunnel open. For direct remote access configure TLS and use `wss://`.
2. In **Settings → Servers**, add `ws://127.0.0.1:7777`. A new database creates the profile `admin`. Enter the actual operator secret followed by `.admin`. The gateway secret cannot manage models. A secret holder can change the profile suffix to another existing profile. Share only within a trusted group.
3. Add a model and ask the default workspace to list filenames without editing. Inspect the tool result and verify the environment. Reconnect and check the conversation and message are still there.
4. For unattended runs stop the manual processes, supervise both with [launchd](https://github.com/0xfakeSpike/ollupi/tree/main/examples/launchd) and keep the Mac awake. Match the service account, home, credentials and ports to the trial. Browser actions still need a connected Desktop.

## 4. Back up and restore

Stop writes and copy `data/` and `attachments/` together. Back up runner files, startup settings and credentials separately. The deployment database contains plaintext secrets and needs mode 0600. Test recovery in an isolated directory. Verify profiles, history, attachments and checkout paths. Avoid running duplicate schedules.

[Flags, NAS and TLS](https://github.com/0xfakeSpike/ollupi/blob/main/docs/serve.md) · [Troubleshooting](/app/troubleshooting) · [Operations](/integrate/operations)
