# Ollupi Docs

The website and documentation for the three Ollupi runtime components:

- [ollupi](https://github.com/0xfakeSpike/ollupi), the Go engine and server;
- [ollupi-desktop](https://github.com/0xfakeSpike/ollupi-desktop), the Electron client and local/remote runtime orchestrator; and
- [ollupi-sandbox-macos](https://github.com/0xfakeSpike/ollupi-sandbox-macos), the independent macOS Seatbelt runner.

The site is published at <https://0xfakespike.github.io/ollupi-docs/>. Unless a page says that it describes an older milestone, the current documentation tracks engine `v0.35.18`, Desktop `v0.8.22`, and the runner on its current `main` branch.

## Where things live

- Long-form documentation and the site are in this repository, under `docs/`.
- Engine figures stay in `ollupi/docs/images`; brand marks stay in `ollupi-desktop/assets/brand`. `scripts/sync.mjs` copies them in at build time; the copies are not committed.
- Runner behavior is documented here and in the runner repository's own `README.md`.

## Develop

Keep this repository next to the three source checkouts. The documentation build currently reads generated material from `ollupi` and `ollupi-desktop`; keeping the runner beside them makes cross-repository contract checks reproducible.

```bash
pnpm install
pnpm dev
```

## Publish

A push to `main` deploys the site, and it rebuilds daily to pick up changes in the code repositories. To publish those changes right away:

```bash
gh workflow run deploy.yml -R 0xfakeSpike/ollupi-docs
```
