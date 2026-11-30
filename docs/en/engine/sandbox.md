# Sandbox

Tools use `sandbox.Box` to run commands and access files. Ollupi manages environment state and calls a provider. The independent Mac runner enforces macOS Seatbelt, and the Cloudflare provider connects to a bridge. Approvals control what a user authorizes. The provider controls what the approved tool can reach. See [Approvals and permissions](/engine/permissions).

::: info Full page in Chinese
This page is being translated. The complete version, with every detail and code reference, is [in Chinese](/zh/engine/sandbox).
:::

The full page covers:

- Why it is designed this way
- The Box interface
- Three modes
- Path rules
- Environment variables
- Network
- Process cleanup
- Reporting denials
- Full access
- Cloud sandbox entry point
- Limits and known issues
