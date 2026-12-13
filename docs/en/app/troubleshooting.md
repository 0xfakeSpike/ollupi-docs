# Troubleshooting

## The task looks stuck

| Symptom | First check |
|---|---|
| Disconnected after sending | Reconnect and inspect the last message before sending again |
| Todo has no result | Open the target project conversation for approvals, questions or a failed tool |
| File is missing | Check server, profile, workspace and environment. Uncommitted edits stay in their checkout |
| Model input too large | Reduce new attachments and message size. Starting over only removes history |
| Tool outcome unknown | Inspect files, commits or the external system before retrying |


## Startup and connections

- **Local startup fails:** check that ports `59191` and `59188` are free. The runner must pass its authenticated `/health` check before Ollupi starts. Open the app log and `local-server.log`; a healthy Ollupi alone does not prove the Sandbox is connected.
- **A deployment database error appears:** `<OLLUPI_HOME>/data/deployment.sqlite` must be a regular file with mode `0600`. It contains plaintext model and Sandbox credentials.
- **A remote connection fails:** `401` is the Ollupi gateway token or profile; a Cloudflare `403` is normally the Access service token or policy; `403 host not allowed` means the tunnel did not rewrite Host and Ollupi was not given `--allow-host`.
- **A command or checkout fails:** confirm the environment's provider is available. Standalone Ollupi cannot execute files or commands without an external Mac runner or Cloudflare provider.
- **Protocol mismatch**. Confirm the selected server, update Desktop and ask the deployment operator to verify the paired versions. Reconnect and check the original conversation before resending.

[Server setup](/operate/server) · [Backup and recovery](/app/config)
