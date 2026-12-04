# Settings

A user's own settings include redaction, memory and learning switches, the deployment-model connections used for new conversations and memory extraction, and the user's permission layer. A client reads them with `settings/read`, changes switches or `model` / `learnModel` with `settings/update`, changes permissions with `settings/updatePermissions`, and follows changes with sequenced `settings/changed` notifications. New choices must exist in the current deployment catalog; an empty `model` selects its first entry and an empty `learnModel` disables extraction. Removing a selected connection from the catalog does not rewrite the stored setting: the effective conversation default falls back to the first model, while extraction stops.

::: info Full page in Chinese
This page is being translated. The complete version, with every method, notification, type and real message, is [in Chinese](/zh/integrate/protocol/settings).
:::

The full page covers:

- Concepts and state
- Typical flow
- Methods: `settings/read`, `settings/update`, `settings/updatePermissions`
- Notification: `settings/changed`, including `seq`
- Types: `SettingsRow`, `SettingsReadResult`, including `model` and `learnModel`
- Errors and limits
- Code locations
