---
type: guide
title: Quickstart
description: A guide to getting started with OpenWiki, including essential commands and repository navigation.
tags: [getting-started, documentation, wiki]
sources:
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
generated: { by: "openwiki/0.7.3", at: "2026-11-18T07:35:56.312Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-18T07:35:56.312Z
---

# OpenWiki Quickstart Guide

## Overview

OpenWiki is a reusable Total Recall plugin that owns documentation bootstrap, generation, search and ingestion — a multi-repo knowledge graph and documentation wiki engine. It ships as a brick and as an installable plugin, exposes the CLI command `openwiki` (run as `npx total-recall openwiki <subcommand>`), and renders a dashboard panel for browsing wiki hubs.

The plugin itself owns documentation bootstrap and templates; Total Recall core initializes portable memory without creating OpenWiki pages. After installing this plugin, create missing documentation explicitly.

## Install it

Install the plugin into your Total Recall environment and run it:

```bash
total-recall plugin install https://github.com/gregiteen/tr-plugin-openwiki.git
total-recall openwiki --help
```

OpenWiki keeps no model, provider or credential ([src/config.mjs](../src/config.mjs)): wiki generation runs as background Metaharness jobs (`total-recall meta-harness route ... --execute --background`), and Metaharness chooses each job's harness and model ([src/jobs.mjs](../src/jobs.mjs)). The former `token` subcommand and the bundled generator under `vendor/` no longer exist. Bootstrap, `hubs`, `graph`, `lint` and `search` are local.

Offer it to your other Total Recall nodes over the mesh:

```bash
npx total-recall plugin share openwiki
```

Peers install it with `npx total-recall plugin install peer:<this-node>/openwiki`.

## Vendor it into a project

For apps you build and ship, vendor the brick instead of installing the full plugin. From the project directory:

```bash
total-recall plugin vendor https://github.com/gregiteen/tr-plugin-openwiki.git
```

This copies the reduced capability and package metadata into `bricks/openwiki` and records it in `tr-bricks.json`. The brick ([BRICK.md](../capability/BRICK.md)) covers local hub discovery, inspection, bootstrap and planning helpers; the full host CLI, generator, ingestion, UI and scheduled tasks stay with the installed plugin.

## Bootstrap documentation

Bootstrap creates missing pages from the plugin's templates in the brain's `openwiki/` directory, and optionally in a repository. Both paths must be absolute:

```bash
total-recall openwiki bootstrap --brain /absolute/path/to/brain \
  --project-root /absolute/path/to/repository --json
```

- `--brain` (required): the brain directory whose `openwiki/` directory is seeded.
- `--project-root` (optional): also seeds repository documentation; omit it to seed only the brain.
- `--dry-run`: reports planned pages without writing.
- `--json`: emits a machine-readable result with `files_created`, `files_preserved` and `files_planned`.

Bootstrap is a local, Node-only create operation: it requires no credentials, no Total Recall server, no ingestion and no provider request. Existing files and page symlinks are preserved, and a symlinked destination directory or a non-file page fails explicitly. A successful bootstrap does not claim indexing or runtime readiness — see [Documentation Generation](workflows/documentation-generation.md) for what happens next.

## Browse, search and inspect

```bash
total-recall openwiki hubs --json                 # list repository wiki hubs
total-recall openwiki search "<terms>"            # search evidence passages
total-recall openwiki graph --format mermaid      # dump link topology (json | mermaid | dot)
total-recall openwiki lint --json                 # report broken links / structural issues
total-recall openwiki status --json               # plugin and provider status
```

`search` reads workspace, registered-vault or mesh hubs (`--all-vaults`, `--node <name>`, `--limit <n>`); `graph` accepts `--all-vaults` and `--node` too. `context "<task>" --json` returns task-relevant wiki passages with provenance and freshness, which is the entrypoint an agent should prefer over reading pages directly.

## Generate and refresh

`generate` starts a background Metaharness wiki job for one repository, and `refresh --apply` collects finished jobs and starts jobs for stale wikis:

```bash
total-recall openwiki generate --repo <name> [--force] [--dry-run] [--node <node>] --json
total-recall openwiki refresh                 # report only
total-recall openwiki refresh --apply --concurrency 2 --json
total-recall openwiki refresh --diagnostics [--slot <local-minute>]
total-recall openwiki auto-refresh --json     # same as refresh --apply
total-recall openwiki exclude [<name|absolute path>...] [--remove] --json
total-recall openwiki config [show|get <key>|set <key> <value>|reset] --json
```

- `generate` creates the wiki (`init`) when the repository has no `.md` page in `openwiki/` or when `--force` is given; otherwise it runs an `update` job. It returns the job id and log path, and fails if a job for that repository is still uncollected ([src/generate.mjs](../src/generate.mjs)).
- `refresh` is a report by default; `--apply` first collects each finished job, then starts a job for every due project, up to `--concurrency` (default 2, minus jobs already running). `--force` ignores the staleness and retry-interval checks, but refresh never creates a wiki: a project without a finished wiki is reported as `no-wiki` and needs `generate` ([cli.mjs](../cli.mjs), [src/refresh.mjs](../src/refresh.mjs)).
- The only configurable setting is `timeout_ms` (default 1800000, allowed 60000–5400000); there is no provider, model or key setting.

See [Documentation Generation](workflows/documentation-generation.md) for the job lifecycle and acceptance checks.

## Ingest and schedule

```bash
total-recall openwiki ingest <directory> --project --json
total-recall openwiki schedule --task auto-refresh --node <name> --json
```

`ingest` imports documentation through the existing memory CLI. One scheduled task ships in [plugin.json](../plugin.json): `auto-refresh` (`20 1-5 * * *`, `timeout_ms` 300000, placement `selected-node`). It stays idle until `schedule --node <name>` (or `--node self`) selects a node, and `schedule --off` clears the selection. The upstream-release `watch` task and subcommand were removed in 0.5.0. Use `openwiki exclude` to skip repositories.

## Next steps

- Browse repositories and their page sets from the dashboard's Plugins folder — open **OpenWiki** to search workspace passages, read indexed Markdown pages and inspect links between them.
- Customize the panel theme in the root `DESIGN.md`; the 13 owner blocks in `ui/chunks/` compose into pages and drawers.
- Read [Core Components](architecture/core-components.md) for how the CLI, job driver, graph and UI fit together.
- Read [Documentation Generation](workflows/documentation-generation.md) for the generation and refresh pipeline.

Treat source code and tests as the authority over any wiki page.
