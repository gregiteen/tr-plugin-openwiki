---
title: OpenWiki quickstart
description: Install OpenWiki and use its commands to bootstrap, inspect, generate, and ingest repository documentation.
type: guide
tags: [getting-started, documentation, wiki]
---

# OpenWiki quickstart

## Install the plugin

OpenWiki owns repository documentation bootstrap, evidence search, link inspection, and ingestion. Its CLI also starts and collects background wiki jobs through Metaharness. The [plugin manifest](../plugin.json) and [CLI](../cli.mjs) define the installed entry points.

```sh
total-recall plugin install https://github.com/gregiteen/tr-plugin-openwiki.git
total-recall openwiki --help
total-recall openwiki status --json
```

The [repository README](../README.md) also shows how to share the plugin with a mesh peer or vendor the [standalone capability brick](../capability/BRICK.md) for local discovery, inspection, and scaffolding in another project.

## Bootstrap templates

Preview the bundled templates for an absolute brain path, and optionally a project root.

```sh
total-recall openwiki bootstrap --brain /absolute/path/to/brain \
  --project-root /absolute/path/to/repository --dry-run --json
```

Omit `--project-root` to seed only the brain. Remove `--dry-run` to write missing pages. The receipt includes `files_created`, `files_preserved`, and `files_planned`. Bootstrap preserves existing files and page symlinks and rejects a symlinked destination directory or a page path occupied by a non-file. It is a local Node.js operation with no provider or server dependency. See [src/bootstrap.mjs](../src/bootstrap.mjs).

## Read and inspect a wiki

Run these commands from the repository root.

```sh
total-recall openwiki hubs --json
total-recall openwiki search "<terms>" --limit 10
total-recall openwiki context "<task>" --json
total-recall openwiki graph --format mermaid
total-recall openwiki lint --json
```

`hubs` lists top-level Markdown files in `openwiki/`. Search, graph, and lint also scan nested pages. `context` returns task-relevant wiki passages and explicitly linked workspace source excerpts, with provenance and freshness diagnostics. See the [CLI](../cli.mjs), [context provider](../src/context-provider.mjs), and [mesh and vault options](integrations/mesh-vaults.md).

## Generate and refresh

```sh
total-recall openwiki generate --repo <name> --dry-run --json
total-recall openwiki generate --repo <name> --json
total-recall openwiki refresh --repo <name> --json
total-recall openwiki refresh --repo <name> --apply --json
```

`generate` starts a job for the selected repository or current workspace. Metaharness chooses the harness and model. Once the job finishes, `refresh --apply` collects it and commits accepted changes under `openwiki/`. A plain `refresh` reports status. See the [generation guide](workflows/documentation-generation.md), [scheduled refresh guide](workflows/scheduled-refresh.md), and [job collector](../src/jobs.mjs).

## Import pages into memory

```sh
total-recall openwiki ingest openwiki --dry-run --project --json
total-recall openwiki ingest openwiki --project --json
```

Ingestion recursively scans Markdown from the supplied directory and imports each page through Total Recall's `remember` command. The project brain is the default. Pass `--global` to select the global brain. A dry run reports planned imports. See [src/ingest.mjs](../src/ingest.mjs).

Use the [documentation index](index.md) to find the [core components](architecture/core-components.md), [job lifecycle](architecture/wiki-jobs.md), and [dashboard wiki atlas](integrations/workspace-atlas.md).
