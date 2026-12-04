# Troubleshooting

This page is arranged by what you see: what you see, why, and what to do. Each section ends with a link to the page that covers the topic in full.

::: info Full page in Chinese
This page is being translated. The complete version is [in Chinese](/zh/app/troubleshooting).
:::

Current first checks:

- **Local startup fails:** check that ports `59191` and `59188` are free. The runner must pass its authenticated `/health` check before Ollupi starts. Open the app log and `local-server.log`; a healthy Ollupi alone does not prove the Sandbox is connected.
- **A deployment database error appears:** `<OLLUPI_HOME>/data/deployment.sqlite` must be a regular file with mode `0600`. It contains plaintext model and Sandbox credentials.
- **A remote connection fails:** `401` is the Ollupi gateway token or profile; a Cloudflare `403` is normally the Access service token or policy; `403 host not allowed` means the tunnel did not rewrite Host and Ollupi was not given `--allow-host`.
- **A command or checkout fails:** confirm the environment's provider is available. Standalone Ollupi cannot execute files or commands without an external Mac runner or Cloudflare provider.
- **The UI reports a protocol mismatch:** run a Desktop version generated from the deployed Ollupi schema. For a release build, verify `pnpm protocol:check` against the same `OLLUPI_DIR` used for the bundled binary.
- A change to the configuration or a skill has not taken effect
- Model call errors: a turn that stops at "this turn failed"; 429s, server errors and dropped connections; a model list that cannot be fetched
- A command stopped by the sandbox
- An MCP server shown as "not connected"
- "Reconnecting…" in the sidebar
- Where the logs are
- Starting over
