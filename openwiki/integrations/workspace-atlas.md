---
title: Workspace wiki atlas
description: The dashboard panel lists wiki pages and exposes read operations for generation status, passage search, topology, and link health.
type: reference
tags: [openwiki, dashboard, ui]
---

# Workspace wiki atlas

The [manifest](../../plugin.json) registers the dashboard's `openwiki-panel` custom element and [design tokens](../../DESIGN.md). The panel issues the following requests through its host. See [ui/panel.js](../../ui/panel.js) and the [CLI handlers](../../cli.mjs).

| Control or area | Operation | What the panel displays |
| --- | --- | --- |
| Refresh index | `hubs` and `status` | The workspace page count and the first 12 page titles and filenames, alongside the generation method returned by `status`. |
| Search wiki evidence | `search <query> --limit 8` | Matching titles, snippets, file and line references, plus the total hit count. |
| Inspect links | `graph --format json` | Page, link, and unlinked-page counts, plus up to 12 edges and four orphan names. |
| Check health | `lint` | Link health, broken-link and orphan counts, and up to 12 issues. |

The scope selector adds `--all-vaults` to search, graph, and lint when set to **All registered wikis**. The index itself always uses workspace scope. See [ui/panel.js](../../ui/panel.js) and [mesh and vault discovery](mesh-vaults.md).

## Job and refresh information

The owner blocks cover [starting a wiki job](../../ui/chunks/generate-wiki.md), [refresh reports](../../ui/chunks/refresh-report.md), [scheduled refresh](../../ui/chunks/auto-refresh.md), and [job settings](../../ui/chunks/generator-settings.md). The block whose ID is still `upstream-record` now shows [wiki generation status](../../ui/chunks/upstream-record.md) from `status:/generation`. It describes background jobs and Metaharness choosing the harness and model. The old upstream watcher, propagation, and provider credential blocks were removed with those commands. See [ui/panel.js](../../ui/panel.js), the [manifest](../../plugin.json), and the [release migration record](../../docs/projects/in-progress/OPENWIKI_UPSTREAM_WATCHER/OPENWIKI_UPSTREAM_WATCHER_PROJECT_TRACKER.md).
