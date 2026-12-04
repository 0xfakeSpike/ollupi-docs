# Extension points

Ollupi has two assembly levels. Use `server.Config` when the standard gateway, profile tokens and store are what you want. Use `host.Config` when your Go process owns the lower-level model, tool, sandbox or gateway wiring. The contracts on this page were checked against engine `v0.35.14`.

| Extension | Current contract | Default/current built-in |
|---|---|---|
| Model transport | `host.Config.Dial` (`host.Dial`) | OpenAI-compatible, Anthropic or Gemini client selected from the catalog row |
| Per-user model account | `host.Config.ClientFor(user, connection)` | One dialled client and concurrency quota shared by users for each catalog model |
| Tools | `host.Config.Tools []kit.Provider` or `server.Config.Tools` | Engine built-ins plus each user's MCP and connected-device tools |
| Execution backend | `host.Config.Sandboxes map[string]sandbox.Provider`; select `Sandbox` | Built-in Mac runner and Cloudflare providers in the standalone server assembly |
| Gateway identity and admission | `gateway.Options.Authenticate`, `Admit`, allowed hosts/origins and connection options | `server.New` uses gateway/operator profile tokens |
| First profile and skills | `server.Config.First`, `StarterSkills` | The standalone command creates `admin`; starter skills are optional |

Older releases exposed attachment storage and the shard catalog as host-level extension examples. Current `host.New` uses `<Home>/attachments`, and the model catalog lives in the store and is managed through the operator protocol; they are not current `host.Config` fields.

## Models

`host.Dial` receives the stored `account.ModelProvider` and `account.ProviderModel` and returns an `llm.Client`. A nil dialer selects the built-in client from the provider's API type. The returned client must enforce the model's declared limits and be safe for concurrent use.

`ClientFor` is the per-user override. It is called with the user ID and connection ID when a model call starts. Return a stable, cached client for that user: constructing a fresh client on every call also constructs a fresh concurrency limiter and defeats the cap. Catalog limits still define prompt sizing, so the override must agree with them.

The model catalog itself is deployment-owned state in the store. An operator replaces it through `catalog/set`; ordinary users select their default and learning model from what the deployment serves.

## Tools

A `kit.Provider` has three methods:

```go
type Provider interface {
    Name() (id string, description string)
    Tools(context.Context) ([]kit.Spec, error)
    Invoke(context.Context, tool.Call) (kit.Result, error)
}
```

Tool names are global within one user's registry, so providers must return a stable, non-empty ID and unique tool names. `tool.Call.Caller` identifies the user, thread, workspace, environment, root and role; a provider is responsible for enforcing isolation in every external system it touches.

Annotations guide the default approval decision but do not bypass policy. Use `Spec.Content` when policy needs structured targets, and `Spec.Prepare` when execution content must be frozen before approval and re-used afterward. `Background` declares whether a call may leave the turn for the tool pool. Device tools set `Client`; the server then records a wait and never invokes that provider locally.

## Sandbox providers

Each user environment is one sandbox opened by one provider:

```go
type Provider interface {
    Name() string
    Check(config json.RawMessage) error
    Open(context.Context, sandbox.Env) (sandbox.Box, error)
    Remove(context.Context, sandbox.Env) error
}
```

`Check` validates user-supplied environment configuration. On the first `Open`, create the sandbox and call `env.Keep` before returning its Box; later opens use `env.State` to resume it. `Remove` must be idempotent because the environment row has already been deleted when cleanup runs.

For a conventional remote machine, implement `sandbox.Machine` and wrap it with `sandbox.Remote(machine, roots, summary)`. That wrapper supplies path checks, public-only HTTP transport and common file operations, and deliberately refuses full access. A provider with a different outer boundary may wrap or override that behavior explicitly, as the Cloudflare provider does inside its container.

You do not need to build a provider merely to deploy remotely: the engine already includes Cloudflare and both fixed-jobs and managed-workspace Mac providers. The Mac service lives in the separate `ollupi-sandbox-macos` repository. Use a custom provider when those lifecycle, root or isolation semantics do not fit.

## Authentication and server assembly

`gateway.Options.Authenticate` is required and returns `auth.Identity{User, Operator}`. Return `auth.ErrUnknownToken` for an invalid credential; return another error for a temporary lookup failure so the gateway can tell clients to retry. IDs must be stable and non-empty. Established connections are not automatically revoked when an external token is later removed.

`server.New` is the higher-level assembly used by Desktop's local engine and `ollupi serve`. It wires profile-token authentication, the first profile, tools, sandbox providers and the standard gateway into the same host. A custom deployment can either configure it or build `host.New` plus `gateway.NewServer` directly.

## Code map

| Path | Contract |
|---|---|
| `host/host.go`, `host/models.go` | `host.Config`, `Dial`, per-user clients and runtime assembly |
| `server/server.go` | Standard server assembly and profile-token authentication |
| `tool/kit/kit.go`, `tool/tool.go` | Provider, specification, caller, prepared plan and result |
| `pkg/sandbox/contract.go`, `pkg/sandbox/remote.go` | Provider, Box, Env, Machine and the remote adapter |
| `sandbox/macrunner`, `sandbox/cloudflare` | Current built-in external providers |
| `gateway/serve.go`, `auth/auth.go` | Gateway options and authentication contract |
