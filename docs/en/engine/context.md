# Context management

The timeline shows persisted history. Model calls receive a budgeted view. Clipping and summarizing preserve the original log. See [execution traces](/engine/traces) to inspect what a call received.

## Input budget

Reserve the smaller of Output and one quarter of Context. Subtract that from Context and apply MaxInput if positive. A single user message can take up to 25% of this input budget with a 256-token floor. Comparable usage from the same connection, model and request category can raise the estimate. Calibration never discounts fresh input.

## Tool definitions and memory

When definitions exceed 10% of input and the role has a core and a loader, send core tools and `load_tools` first. Other visible tools can be loaded by name. [Task-specific memory](/engine/memory) uses 2% of input, bounded to 256–3,200 tokens.

## Checkpoints

Above 80% of input, try shorter historical tool results if still within the hard limit. Normally at least 10% of the budget must be replaceable history to justify a summary. Over the hard limit, any replaceable prefix can qualify.

Summary requests target 40% of input. Keep about 20% for recent turns, protecting unseen input and the latest exchange. Checkpoints record the last covered item. Resume from its position in turn order because queued messages can interleave with replies. If fresh attachments plus fixed content still exceed the budget after clipping, reduce the submission or switch models.

See `prompt/window.go`, `prompt/compaction.go`, `prompt/tools.go` and `run/model.go`.
