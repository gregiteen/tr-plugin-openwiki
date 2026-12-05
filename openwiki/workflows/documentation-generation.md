---
type: guide
title: Documentation Generation
description: How OpenWiki starts, collects and accepts background Metaharness wiki jobs through the generate, refresh and auto-refresh commands.
tags: [documentation, workflow, cli, metaharness]
sources:
  - id: openwiki-source-6e6e0516c7e2cc93dd718b69
    resource: repo://cli.mjs
  - id: openwiki-source-6477109f661a55d3a81e9d89
    resource: repo://src/generate.mjs
  - id: openwiki-source-jobs
    resource: repo://src/jobs.mjs
  - id: openwiki-source-f4d77d09b7f63148d1a8942e
    resource: repo://src/refresh.mjs
---

# Documentation Generation

OpenWiki writes wikis as background Metaharness jobs. It names no harness, model, provider or credential: Metaharness chooses them for each job ([src/jobs.mjs](../../src/jobs.mjs), [src/config.mjs](../../src/config.mjs)). The bundled generator `vendor/openwiki.mjs`, provider-key resolution and the `token` subcommand from earlier versions no longer exist.

## Commands

### `generate`

```bash
total-recall openwiki generate [--repo <name>] [--force] [--dry-run] [--node <node>] [--json]
```

Starts one job ([src/generate.mjs](../../src/generate.mjs), [cli.mjs](../../cli.mjs)). `--repo` resolves a registered project by name or root; without it the current directory is used. The mode is `init` when the repository has no `.md` page in `openwiki/` or `--force` is given, otherwise `update`. Errors: excluded repository (use `openwiki exclude --remove`), unknown project, or a job already uncollected. `--dry-run` only reports the target. `--node` re-runs the command on a mesh peer. The result carries `job`, `log` and a `next` hint.

### `refresh` and `auto-refresh`

```bash
total-recall openwiki refresh [--repo <name>] [--apply [--concurrency <n>]] [--force] [--diagnostics [--slot <local-minute>]] [--json]
total-recall openwiki auto-refresh [--repo <name>] [--force] [--json]
```

Without `--apply`, `refresh` reports each project's action (`due`, `current`, `held`, `running`, `no-wiki`, `excluded`, `skipped`). `auto-refresh` is `refresh --apply`. With `--apply`:

1. For each project, `collectJob` handles a previously started job (see below). A `not-started` result does not count and the project is evaluated again.
2. `isDue` selects due projects; a wiki is never created by refresh, only updated ([src/refresh.mjs](../../src/refresh.mjs)).
3. Slots = `--concurrency` (default 2) minus running jobs, further limited by `breakerHeadroom` (the Metaharness circuit breaker and hourly token budget). Projects beyond the slots are `deferred`.
4. `startJob` is called for each remaining due project with `timeout_ms` from the config.

The run exits non-zero when any project failed, or when work was due, nothing started, nothing is running and the budget did not hold it back ("N project(s) due and no job started").

### Scheduling

[plugin.json](../../plugin.json) ships one task, `auto-refresh` at `20 1-5 * * *` with `timeout_ms` 300000 and placement `selected-node`. `total-recall openwiki schedule --node <host>|self|--off` sets `task_nodes['auto-refresh']`; with no node the task is idle ([cli.mjs](../../cli.mjs)).

## Job lifecycle

1. **Start.** `startJob` ensures the managed `.openwikiignore` block, builds the prompt with `buildJobPrompt`, and runs `total-recall meta-harness route ... --execute --background --cwd <repo> --timeout-ms <n> --json` (plus `--max-tokens 3000000` for updates). It writes `openwiki/.refresh-started.json`.
2. **Wait.** `jobState` reports `running`, `finished` (last log line with a boolean `ok`) or `lost`.
3. **Accept.** `acceptJobCommit` requires the commit to change only `openwiki/`, to delete no `.md` page in an update, to change at least one page, to give every changed page `title` and `description` front matter, to include `openwiki/quickstart.md` for a new wiki, and to leave the checkout's own edits to those pages untouched. Accepted pages are restored into the working tree.
4. **Record.** `.refresh-attempt.json` records the action, harness, model, branch, commit and reason. On `initialized` or `refreshed`, `.last-update.json` and `.generation.json` are written, `.run.json` is removed, the job branch is deleted locally and on `origin`, and `commitWiki` commits the job's pages with the marker files (message `Refresh OpenWiki pages (<mode>, <harness> <model>, job <id>)`).
5. **Failure.** A failed job leaves its pages on its branch and keeps the previous generation commit; the next attempt waits until 6 hours after the failed attempt began (`DEFAULT_LOCK_MS`), unless `--force` is given.

## Configuration

```bash
total-recall openwiki config show|get timeout_ms|set timeout_ms <ms>|reset [--json]
```

Only `timeout_ms` exists (default 1800000, range 60000–5400000). Provider, model and token settings were removed.

## State files in `openwiki/`

`.refresh-started.json` (job in flight), `.refresh-attempt.json` (last collected attempt), `.last-update.json`, `.generation.json` (commit and completion time used for staleness) and `.run.json` (run state) are the plugin-maintained `MARKER_FILES`; jobs must not edit them.

## Related Pages

- [Core Components](../architecture/core-components.md)
- [Quick Start](../quickstart.md)
