# Models

`pkg/llm` brings OpenAI-compatible, Anthropic and Gemini APIs together behind one interface. The rest of the engine sees only `Chat` and `Limits`: send messages, receive deltas and a result. Provider-specific reasoning, cache and response details stay inside each client.

```go
type Client interface {
	Chat(ctx context.Context, req ChatRequest, onDelta func(Delta)) (ChatResponse, error)
	Limits(model string) (Limits, error)
}
```

The OpenAI-compatible client now passes `max_tokens` based on `Limits.Answer`. Check configured limits against provider errors before raising concurrency.

Models come from the deployment catalog stored in `data/deployment.sqlite`. Each `account.ModelProvider` declares an API, base URL, key and ordered `ProviderModel` entries; the selectable connection id is `<provider>/<model>`. A model entry carries concurrency, thinking, image support and context limits. `host.New` loads the catalog, dials one client per model and follows catalog changes from the store feed. An empty catalog is valid, but no new turn can start until a model is available.

`settings.model` chooses a user's default conversation model and falls back to the catalog's first model if that choice is unavailable. `settings.learnModel` independently chooses memory learning; no valid choice means no learning calls. Embedders can replace `host.Config.Dial` or `ClientFor`, but catalog metadata remains authoritative for selectable models and limits.

[Full guide in Chinese](/zh/engine/models)

The full page covers:

- Why it is designed this way
- Three clients
- One call
- Deployment catalog and model selection
- Per-model clients and concurrency limits
- Retries
- Reasoning and signature replay
- Cache breakpoints
- Token counting
- Usage
- Per-model settings
- Attachments
- Limits and known issues
