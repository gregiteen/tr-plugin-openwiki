---
title: Scheduled refresh
description: Configure the selected-node refresh task and interpret its repository selection and job outcomes.
type: guide
tags: [openwiki, refresh, scheduling, diagnostics]
---

# Scheduled refresh

The [plugin manifest](../../plugin.json) declares one scheduled task, `auto-refresh`, with schedule `20 1-5 * * *` (01:20 through 05:20, on the hour plus 20 minutes), timeout `300000` milliseconds, and placement `selected-node`. It stays idle until a node is selected. The scheduled command follows the same path as `refresh --apply`, collecting finished jobs and starting background updates for due wikis. The task timeout covers the collection and submission pass. The separate `timeout_ms` config key controls each background wiki job. See the [CLI handlers](../../cli.mjs) and [job launcher](../../src/jobs.mjs).

## Inspect or change placement

```sh
total-recall openwiki schedule --json
total-recall openwiki schedule --task auto-refresh --node <mesh-hostname> --json
total-recall openwiki schedule --node self --json
total-recall openwiki schedule --off --json
```

Select the node that holds the repository checkouts. `--task` defaults to `auto-refresh` and accepts only that task. `--node self` resolves the machine's mesh hostname and errors if none exists. The command stores the selection under `task_nodes['auto-refresh']` in the plugin record. `--off` clears that entry. A read of the schedule reports `task`, `schedule`, `placement`, `node`, and `ready`. See [the schedule handler](../../cli.mjs).

## See which repositories are due

```sh
total-recall openwiki refresh [--repo <name-or-path>] [--apply [--concurrency <n>]] [--force] [--json]
total-recall openwiki auto-refresh --json
total-recall openwiki exclude [<name-or-absolute-path>...] [--remove] [--json]
```

The registry is `~/.agent/skills/total-recall/config/project-registry.json`. OpenWiki deduplicates absolute roots and skips non-Git entries, excluded roots, and repositories without a finished wiki when selecting new updates. A finished wiki has top-level Markdown in `openwiki/` and no unfinished legacy init state. Use [generate](documentation-generation.md) to create a wiki. Both commands honor exclusions when selecting new jobs. The apply pass can still collect a pending job on a selected project before checking its exclusion. With no targets, `exclude` lists saved roots. If a name matches multiple projects, supply an absolute path. See [the refresh and exclusion handlers](../../cli.mjs), [src/refresh.mjs](../../src/refresh.mjs), and [src/generate.mjs](../../src/generate.mjs).

- Staleness counts commits from the valid generation receipt's source commit to HEAD. Without a valid generation receipt, it falls back to the timestamp in `.last-update.json`. A missing update timestamp, unknown commit count, interrupted status, or unfinished run state also marks a wiki stale.
- The count excludes `openwiki/` and the effective default ignore paths. An available Git patch lets OpenWiki subtract commits that only change existing version strings in `package.json`. Before submitting a job, OpenWiki maintains its block in the repository's `.openwikiignore`, preserving owner rules outside it. A default pattern is omitted when it covers a path cited as evidence via `repo://` in wiki Markdown or JSON.
- Ordinary refresh waits six hours from the latest relevant attempt start or accepted update timestamp. An incomplete wiki inside that interval is reported as `held`. `--force` bypasses the freshness and interval checks for a finished wiki. It still respects exclusions and pending jobs.

See [freshness and due-project selection](../../src/refresh.mjs) and [refresh tests](../../test/auto-refresh.test.mjs).

## Concurrency and Metaharness admission

The default concurrency is two. The apply pass subtracts running jobs in the selected report and checks `meta-harness alerts check --dry-run --json` if due work and free slots remain. An open circuit breaker allows zero new jobs. With finite hourly figures, the additional cap is the remaining background tokens divided by `3000000`, rounded down with a floor of zero. If the breaker check fails or has no breaker payload, Metaharness applies admission when the job is submitted. See [refresh admission](../../cli.mjs) and [breakerHeadroom](../../src/jobs.mjs).

Pending jobs that finish are collected before new jobs are selected. A refusal before launch is recorded as `not-started`, so the project can be selected again in the same pass. The success payload distinguishes `counts.dispatched` from `counts.refreshed`. Work beyond the available slots is reported as `deferred`. A failed submission or collection, a commit error, or due work that starts nothing while no job runs makes the apply command exit 1. A deferral caused by the Metaharness budget alone allows a successful exit. See [the refresh handler](../../cli.mjs), [job results](../../src/jobs.mjs), and [refresh tests](../../test/auto-refresh.test.mjs).

## Diagnose a run

```sh
total-recall openwiki refresh --repo <name-or-path> --diagnostics
total-recall openwiki refresh --diagnostics --slot <local-minute>
```

Diagnostics returns JSON with matching `plugin.task_run` events for OpenWiki `auto-refresh`, plus the retained `openwiki/.refresh-attempt.json` for each selected project. It shows the latest task event unless `--slot` selects a specific retained slot. Task events keep an output tail. Each attempt names its Metaharness log. Missing or unreadable attempt files have a per-project `logError`, and a task-event read failure sets `eventError` and exits 1. See [src/refresh-diagnostics.mjs](../../src/refresh-diagnostics.mjs) and the [diagnostics branch of the CLI](../../cli.mjs).
