# Config reference

Every structure a host fills when it assembles the engine is on this page: `host.Config`, `gateway.Options`, `wshub.Options` and `shard.Member`. Current `host.Config` has `Dial` and optional `ClientFor`, but no `Models`, `Connections`, `Memory` or `SkillsDir` fields. Models and credentials are the persisted deployment catalog; users choose `Model` and `LearnModel` in their settings. Skills are per-user SQLite packages.

Execution environments come only from `Sandboxes map[string]sandbox.Provider` plus the default `Sandbox` id. Thread slots (`Slots`, `UserSlots`, `RunLimit`) and background-task slots (`TaskSlots`, `UserTaskSlots`, `TaskLimit`) are configured separately. `gateway.Options.Authenticate` is required and returns `auth.Identity{User, Operator}`; there is no `Token` shortcut on `gateway.Options`.

For the standalone `ollupi serve` launcher, `data/deployment.sqlite` also contains saved Cloudflare/Mac entries in `sandbox_endpoints`; the launcher reads them at startup to build the provider map. That table is launcher deployment configuration, not a replacement for `host.Config.Sandboxes` in an embedded host.

::: info Full page in Chinese
This page is being translated. The complete version is [in Chinese](/zh/integrate/config).
:::

The full page covers:

- `host.Config`: every field, its default, and the defaults that only replace zero
- Deployment catalog: `ModelProvider`, `ProviderModel` and `llm.Limits`
- `gateway.Options`, including `Connections` (`wshub.Options`) and `Admit`
- `shard.Member`
- `schedule.New` and how `host.New` calls it
- Code locations
