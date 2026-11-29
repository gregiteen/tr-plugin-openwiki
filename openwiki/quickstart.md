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

Manage its credentials with `total-recall auth secret` (or `total-recall openwiki token set <provider> --stdin`) and its skills with `total-recall skill`. Only model-backed generation needs credentials; bootstrap, `hubs`, `graph`, `lint` and `search` are local.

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

<!-- openwiki: broken internal link [../workflows/documentation-generation.md] file "../workflows/documentation-generation.md" does not exist. Fix the href or restore the target, then delete this comment. -->
Bootstrap is a local, Node-only create operation: it requires no credentials, no Total Recall server, no ingestion and no provider request. Existing files and page symlinks are preserved, and a symlinked destination directory or a non-file page fails explicitly. A successful bootstrap does not claim indexing or runtime readiness — see [Documentation Generation](../workflows/documentation-generation.md) for what happens next.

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

`generate` writes documentation for a registered repository or the current workspace, and `refresh` regenerates the generated pages of registered projects:

```bash
total-recall openwiki generate --repo <name> --json
total-recall openwiki refresh                 # report only
total-recall openwiki refresh --apply \
  --concurrency 2 --budget-ms 540000 --json   # perform the refreshes
total-recall openwiki auto-refresh --json
```

<!-- openwiki: broken internal link [../workflows/documentation-generation.md] file "../workflows/documentation-generation.md" does not exist. Fix the href or restore the target, then delete this comment. -->
`refresh` is a report by default because regenerating a repository's documentation is a write to that repository; `--apply` performs it, and `--force` ignores the change heuristic. Failures are explicit rather than silent: an apply run refuses to start without a configured model or a stored provider key, and a run that lacks time for a full generation inside its `--budget-ms` window skips the remaining repositories instead of starting work the task runner would kill. See [Documentation Generation](../workflows/documentation-generation.md).

## Ingest and schedule

```bash
total-recall openwiki ingest <directory> --project --json
total-recall openwiki watch --check-only --json
total-recall openwiki schedule --task auto-refresh --node <name> --json
```

`ingest` imports documentation through the existing memory CLI. Two scheduled tasks ship enabled: `watch` (upstream release check, `0 */4 * * *`) and `auto-refresh` (nightly documentation refresh, `20 1-5 * * *`), both placed on the selected node. Use `total-recall openwiki schedule --off` to disable them, and `openwiki exclude` to skip targets.

## Next steps

- Browse repositories and their page sets from the dashboard's Plugins folder — open **OpenWiki** to search workspace passages, read indexed Markdown pages and inspect links between them.
- Customize the panel theme in the root `DESIGN.md`; the 16 owner blocks in `ui/chunks/` compose into pages and drawers.
<!-- openwiki: broken internal link [../architecture/core-components.md] file "../architecture/core-components.md" does not exist. Fix the href or restore the target, then delete this comment. -->
- Read [Core Components](../architecture/core-components.md) for how the CLI, generator, graph and UI fit together.
<!-- openwiki: broken internal link [../workflows/documentation-generation.md] file "../workflows/documentation-generation.md" does not exist. Fix the href or restore the target, then delete this comment. -->
- Read [Documentation Generation](../workflows/documentation-generation.md) for the generation and refresh pipeline.

Treat source code and tests as the authority over any wiki page.
