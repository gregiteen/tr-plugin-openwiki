---
title: Core architecture components
description: This page describes the modules and entry points that implement OpenWiki.
type: architecture
tags: [architecture, components, openwiki]
---

# Core architecture components

The [manifest](../../plugin.json) registers the `openwiki` [CLI handler](../../cli.mjs), the host's `context-provider` runtime module, the `openwiki-panel` element, and the selected-node `auto-refresh` task. The [standalone capability](../../capability/index.mjs) exports local hub discovery, Markdown parsing, staleness inspection, scaffolding, and pure version and propagation planning helpers.

## Configuration

[src/config.mjs](../../src/config.mjs) resolves the configuration path from an explicit `configPath`, then `OPENWIKI_CONFIG_PATH`, then `~/.agent/skills/total-recall/config/openwiki.json`.

- `timeout_ms` defaults to `1800000` (30 minutes). The CLI accepts integers from `60000` to `5400000` inclusive.
- `exclude` defaults to an empty list. The loader keeps absolute repository roots, resolves them, removes duplicates, and sorts them. The `exclude` command manages the list, and `config reset` keeps it.
- Missing or malformed config loads defaults. Invalid stored timeouts fall back to the default, and legacy keys are dropped. Saves write a temporary file and rename it into place. `timeout_ms` is the only key accepted by `config get` and `config set`. Metaharness owns harness and model selection.

See [src/config.mjs](../../src/config.mjs), the [CLI config and exclusion handlers](../../cli.mjs), and [scheduled refresh](../workflows/scheduled-refresh.md).

## Context and search

`retrieveContext` retrieves task evidence from the current workspace. It uses exact lexical task terms, up to three wiki seed passages, and up to two references on each matched line. Candidates are deduplicated by relative path and starting line. The default output limit is six excerpts of up to 1,000 characters each. The caps are six excerpts and 1,400 characters per excerpt. Wiki seed scores range from 0.2 to 0.9, and linked excerpts receive 0.8 times their seed's score. See [src/context-provider.mjs](../../src/context-provider.mjs) and [src/search.mjs](../../src/search.mjs).

Wiki passages omit front matter. References must resolve to regular text files inside the selected workspace. Sensitive paths, unsupported extensions, files above 512 KiB, and files containing NUL bytes are rejected. Results include file paths, line ranges, hashes, and a `wikiFreshness` value. The provider reports `true` if the staleness check marks the wiki stale. Otherwise, incomplete generation, missing freshness evidence, uncommitted changes outside `openwiki/`, or a failed Git status probe produce `'unknown'`. Verified freshness is `false`. Coverage identifies the scope as `workspace-hubs-and-explicit-source`, with lexical ranking and `repositoryFilesIndexed: false`. See [src/context-provider.mjs](../../src/context-provider.mjs).

Ordinary `search` supports [workspace, registered, and mesh scopes](../integrations/mesh-vaults.md) and defaults to 20 results. It scores matching passages by term count, full-phrase match, and headings, and returns a snippet, section, and line number for each hit. See [src/search.mjs](../../src/search.mjs) and the [CLI](../../cli.mjs).

## Link graph and lint

`graph` builds one node per discovered hub with the ID `<repoName>:<fileName without .md>`. Relative Markdown links to `.md` targets and wikilinks create edges when they resolve to a discovered page. The graph drops self-links and deduplicates directed edges. In-degree and out-degree count resolved references before deduplication. Nodes with neither incoming nor outgoing links are listed as orphans. The CLI supports JSON, Mermaid, and DOT. See [src/graph.mjs](../../src/graph.mjs).

`lint` checks local link targets and H1 headings and reports orphaned hubs. Graph and lint share link extraction that skips code spans and fenced code blocks. Relative Markdown links resolve from the source page's directory first. Hub lookup then tries the same repository before the global lookup. See [src/lint.mjs](../../src/lint.mjs) and [src/markdown-links.mjs](../../src/markdown-links.mjs).

## Bootstrap and ingestion

`bootstrap` copies bundled templates into the `openwiki/` directory of the requested absolute brain and optional project root. It validates destinations before writing and uses exclusive copies to preserve existing pages. Separately, `ingest` recursively reads an existing directory and calls Total Recall's `remember fact` with an `openwiki-<relative-path-slug>` slug for each Markdown file. See [src/bootstrap.mjs](../../src/bootstrap.mjs) and [src/ingest.mjs](../../src/ingest.mjs).

## Generation and freshness

[src/refresh.mjs](../../src/refresh.mjs) reads the project registry, measures staleness against Git history, and determines which finished wikis are due. [src/generate.mjs](../../src/generate.mjs) resolves a single generation target. [src/jobs.mjs](../../src/jobs.mjs) routes the job, reads its result log, and applies validated changes. See the [Metaharness job lifecycle](wiki-jobs.md) and [scheduled refresh](../workflows/scheduled-refresh.md).

## Removed upstream watcher and bundled generator

The upstream release watcher, its `watch` task and command, the `propagate` command, the bundled generator, and the `token` command were removed in OpenWiki 0.5.0. The installed plugin now schedules only `auto-refresh`, which responds to repository changes. The standalone capability still exports `compareSemanticVersions`, `createPropagationPlan`, and `formatPropagationReceipt` as pure helpers. See [the current manifest](../../plugin.json), [implemented CLI commands](../../cli.mjs), [capability exports](../../capability/index.mjs), and the [release migration record](../../docs/projects/in-progress/OPENWIKI_UPSTREAM_WATCHER/OPENWIKI_UPSTREAM_WATCHER_PROJECT_TRACKER.md).
