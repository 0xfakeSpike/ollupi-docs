# Local Ollupi and Mac Sandbox

**Start on this Mac** runs two bundled processes. Ollupi listens on `127.0.0.1:59188` and Mac Sandbox on `127.0.0.1:59191`. Desktop checks the runner's authenticated health endpoint before starting Ollupi. The window connects to Ollupi over its WebSocket gateway and registers the device's browser tools.

Remote mode connects to the selected Ollupi server. Desktop stops the local processes it manages on a server switch or when the app quits.

The `sandbox_endpoints` table in `~/.ollupi/data/sandbox-settings.sqlite` keeps the Cloudflare bridge and Mac runner connections. The file uses mode `0600` and stores tokens in plaintext. Standalone Ollupi reads the same database and skips the Desktop loopback row. Desktop uses the Mac runner's loopback API to reopen existing local workspaces at their saved paths. The standalone Mac runner supports GitHub checkouts, commands, and file operations in `mac-workspace` mode. The `mac-jobs` mode provides configured jobs and workspace file reads.

See the [Chinese page](/zh/desktop/sidecar) for implementation details.
