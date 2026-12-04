# Local Ollupi and Mac Sandbox

**Start on this Mac** runs two bundled processes. Ollupi listens on `127.0.0.1:59188` and Mac Sandbox on `127.0.0.1:59191`. Desktop checks the runner's authenticated health endpoint before starting Ollupi. The window connects to Ollupi over its WebSocket gateway and registers the device's browser tools.

Remote mode connects to the selected Ollupi server. Desktop stops the local processes it manages on a server switch or when the app quits.

Open **Settings → Environments → Add environment → Sandbox service configuration**, choose the service type, and save its URL, token, and base directory together. The Mac runner supports a folder picker and generates a token on first save if left blank. Its settings apply on the next local start, and automatic checkouts go under `<user-id>/<environment-id>/repositories/<owner>/<repo>` within that base. The Cloudflare base is a container path under `/workspace`, and saving restarts local Ollupi. `OLLUPI_HOME` controls the Ollupi data directory.

Local and standalone Ollupi use the same `mac-workspace` API for GitHub checkouts, commands, files, and interactive terminals. Terminals are enabled by runner configuration. Desktop enables them for its runner, which listens on loopback. The local runner keeps environment directories under `~/.ollupi/users`.

Desktop passes the runner address and token to Ollupi as an ephemeral `mac` connection so it does not overwrite a standalone deployment's endpoint. The `sandbox_endpoints` table in `~/.ollupi/data/deployment.sqlite` stores Desktop's editable local settings in the `mac-managed` row, including `root_path`, alongside saved standalone `mac` and `cloudflare` rows. The deployment database also holds the shared model catalog. The file uses mode `0600` and stores tokens and model API keys in plaintext. On upgrade, Ollupi imports the old `sandbox-settings.sqlite` once and leaves the source file in place.

See the [Chinese page](/zh/desktop/sidecar) for implementation details.
