---
title: Documentation generation
description: Start an on-demand OpenWiki job and collect its result in a registered checkout.
type: guide
tags: [documentation, generation, cli]
---

# Documentation generation

## Preview and start

```sh
total-recall openwiki generate [--repo <name-or-path>] [--force] [--dry-run] [--node <node>] [--json]
```

- With no `--repo`, the command selects the current working directory. `--repo` matches a registered project's name or absolute root. An excluded root is refused even when selected from its own checkout.
- `--dry-run` reports the target and `openwiki/` output path without starting a job. Starting a job requires a Git repository with a source commit.
- A repository with no top-level wiki Markdown starts an `init` job. An existing wiki starts an `update` job. `generate --force` requests `init`, including when the repository already has a wiki.
- A job awaiting collection blocks a new `generate` job for the same root. A successful start returns the job ID, mode, and log path.
- For a remote checkout, `--node <node>` sends the command through the [mesh integration](../integrations/mesh-vaults.md). The remote node resolves the target and starts the job.

See the [CLI handler](../../cli.mjs), [target and mode selection](../../src/generate.mjs), and [job launcher](../../src/jobs.mjs).

## Collect the result

On the node holding the registered checkout, run:

```sh
total-recall openwiki refresh --repo <name-or-path> --json
total-recall openwiki refresh --repo <name-or-path> --apply --json
```

The first command reports the stored job. The apply command reads the job's log. It leaves running jobs in place and collects finished jobs before checking which repositories are due. When generating from an unregistered current workspace, the project must appear in the registry for `refresh` to select it for collection. The same collection path runs in [scheduled refresh](scheduled-refresh.md).

A successfully collected init reports `initialized`. A successfully collected update reports `refreshed`, including a successful update with no changes. Accepted changes and markers are committed in a dedicated wiki commit. The [job lifecycle reference](../architecture/wiki-jobs.md) covers validation, status markers, and failed collection. See the [refresh handler](../../cli.mjs) and [job collector](../../src/jobs.mjs).

## Configure the job timeout

```sh
total-recall openwiki config show --json
total-recall openwiki config get timeout_ms
total-recall openwiki config set timeout_ms 1800000
total-recall openwiki config reset
```

`timeout_ms` is the only configurable job setting. It defaults to `1800000` milliseconds and accepts `60000` to `5400000` inclusive. Reset restores the default and preserves excluded repositories. Metaharness selects the harness and model for each job. The old provider, model, and `max_tokens` settings and the refresh `--budget-ms` flag were removed with the bundled generator. See [src/config.mjs](../../src/config.mjs), [the CLI](../../cli.mjs), and [routing arguments](../../src/jobs.mjs).
