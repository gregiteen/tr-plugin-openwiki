---
type: architecture
title: Core Architecture Components
description: Key components of the OpenWiki plugin (config, context provider, graph, mesh, refresh driver, Metaharness wiki jobs, bootstrap) and how they interact.
tags: [architecture, components]
sources:
  - id: openwiki-source-f7c9f1e2c6d13db13bb22e16
    resource: repo://src/bootstrap.mjs
  - id: openwiki-source-f59291a2a50e9820058621ad
    resource: repo://src/config.mjs
  - id: openwiki-source-f658c299cd15330b7c6276b6
    resource: repo://src/context-provider.mjs
  - id: openwiki-source-8a56a1c9fa9e738cc4c0d073
    resource: repo://src/graph.mjs
  - id: openwiki-source-1cfb94e31884d0b7878011ae
    resource: repo://src/mesh-vaults.mjs
  - id: openwiki-source-f4d77d09b7f63148d1a8942e
    resource: repo://src/refresh.mjs
  - id: openwiki-source-jobs
    resource: repo://src/jobs.mjs
  - id: openwiki-source-7ff8673f93f2994769acda1a
    resource: repo://test/auto-refresh.test.mjs
  - id: openwiki-source-79c7c1b023abcfd6f7f192f1
    resource: repo://test/bootstrap.test.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-18T07:35:56.312Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-18T07:35:56.312Z
---

# Core Architecture Components

This document outlines the core components of the system architecture, detailing their responsibilities, interactions, and relationships.

## Config Management

[src/config.mjs](../../src/config.mjs) owns the persistent settings that every other component reads. OpenWiki keeps no model, provider or credential: Metaharness chooses the harness and model for each wiki job. The file holds only `timeout_ms` (how long one wiki job may run) and `exclude` (repository roots that refresh must never touch).

- **Location resolution.** `resolveConfigPath` prefers an explicit `configPath`, then `OPENWIKI_CONFIG_PATH`, then `~/.agent/skills/total-recall/config/openwiki.json`.
- **Load is total, never throwing.** `loadOpenWikiConfig` returns `timeout_ms` (default 1800000; accepted range `TIMEOUT_MIN_MS` 60000 to `TIMEOUT_MAX_MS` 5400000, otherwise the default) and `exclude`, normalized to absolute, de-duplicated, sorted roots. A missing, unparseable or non-object file gives the defaults. Keys from older versions (provider, model, `max_tokens`) are dropped.
- **Writes are validated and atomic.** `saveOpenWikiConfig` clamps `timeout_ms` and writes through a temp file plus `rename`. `ALLOWED_CONFIG_KEYS` is only `['timeout_ms']`; `setOpenWikiConfigValue` rejects any other key and any non-integer or out-of-range value. `resetOpenWikiConfig` restores the default timeout but keeps `exclude`, so a reset does not put clones and backups back into the refresh. `setExcludedRoots` replaces the exclusion list and backs `openwiki exclude`.

## Context Provider

[src/context-provider.mjs](../../src/context-provider.mjs) is the native *task evidence* provider: `retrieveContext` returns bounded excerpts from the workspace's own wiki hubs and the source files those hubs cite. It reads and never generates.

- **Inputs and caps.** `task`, `projectRoot`, `limit` (clamped to 6), `maxChars` (clamped to 1400), and an abort `signal`; all are injectable for tests (`search`, `inspectFreshness`, `git`).
- **Ranking.** Terms come from `search.mjs`; matching hubs are found lexically via `searchWikiHubs` with `exactTerms: true`. Each hub passage is scored into `0.2–0.9`, and up to two links on the matched line are followed to produce related candidates at 0.8× the seed score. Candidate ids are `<relative path>:<startLine>`, so duplicates collapse.
- **Freshness gating.** It calls `staleness` and `stillGenerating` from `refresh.mjs`, plus a bounded `git status`, and reports `wikiFreshness` as `true` (stale), `false` (fresh), or `'unknown'` when the generation marker is interrupted, the workspace has uncommitted non-`openwiki/` changes, or git is unavailable. Unknown/stale states are surfaced as diagnostics rather than silently trusted.
- **Safety limits.** `readSource` rejects references outside the workspace, through a symlink, into sensitive directories (`.git`, `.agent`, `.agents`, `node_modules`, `vault`, `memory-vault`, `.env*`, key material), with a non-text extension, above 512 KiB, or containing NUL bytes. OpenWiki pages are excerpted from the body start, skipping frontmatter.
- **Coverage disclosure.** The result advertises `scope: 'workspace-hubs-and-explicit-source'`, `ranking: 'lexical'`, and `repositoryFilesIndexed: false`, so callers know the provider is not a full-repository index.

## Graph

[src/graph.mjs](../../src/graph.mjs) builds a knowledge topology over OpenWiki hubs rather than over an application data model. `buildKnowledgeGraph` discovers hubs (via `discoverAllHubs`), creates one node per hub keyed `<repoName>:<fileName without .md>`, and extracts edges from Markdown links and wikilinks using `markdown-links.mjs`.

- **Edge semantics.** Only `.md` targets that resolve to a known hub produce an edge; self-links are dropped, parallel edges are de-duplicated by `from->to`, and `inDegree`/`outDegree` are maintained on the nodes. Nodes with both degrees at zero are reported as `orphans`.
- **Outputs.** The payload carries `scope`, `counts`, `nodes`, `edges`, `orphans`, and — when `format` is `mermaid` or `dot` — a rendered diagram via `generateMermaidDiagram`/`generateDotDiagram`. Identifiers are sanitized for both syntaxes.
- **Remote dispatch.** Passing `node` (anything other than `local`/`self`) re-runs the same command on a mesh peer through `execOnMeshNode` and parses its JSON, so graph queries compose with the mesh layer.

## Mesh and Vault Discovery

[src/mesh-vaults.mjs](../../src/mesh-vaults.mjs) is the multi-vault and mesh layer shared by the graph and hub commands. It hardcodes no hosts: mesh membership comes from `total-recall mesh status`, and local scope from the project registry.

- `discoverLocalVaults` enumerates the global vault (`~/.agent/skills/total-recall/memory-vault`) plus each registered project's memory vault and `openwiki/` directory.
- `discoverAllHubs` scans the current workspace's `openwiki/`, and with `allVaults` also each project's `openwiki/` and the global vault's `openwiki-hubs`/`openwiki-articles`; nested scans cap at 256 hubs, 8 directory levels, 512 KiB per file and 4 MiB total.
- `execOnMeshNode` shells out to `total-recall mesh exec <node> ...` with shell-quoted arguments and a timeout, and refuses to exec into the local host (`self`) — the guard against ssh-ing a machine into itself.

## Refresh Driver

[src/refresh.mjs](../../src/refresh.mjs) decides which registered projects need a new wiki job. It holds no model, provider or credential; pages are written by Metaharness jobs ([Wiki Jobs](#wiki-jobs)). It owns the "pages are a projection, not canonical memory" contract (`describeRetention`).

- **Registry and exclusion.** `readProjects` reads `~/.agent/skills/total-recall/config/project-registry.json`, de-duplicates by resolved root, and marks projects whose root is in the config `exclude` list.
- **Staleness.** `staleness` compares git HEAD against the generation receipt (`openwiki/.generation.json`, falling back to the `.last-update.json` timestamp), counts commits outside `openwiki/` and outside the default ignores, and subtracts commits that only change version strings in `package.json` (`versionOnlyCommits`). A project is stale when the marker is absent, the count is unknown, commits remain, or the run is interrupted or still generating. All git calls go through `total-recall git`.
- **Ignores.** `DEFAULT_IGNORES` (lockfiles, compiled agent instruction files and copied Total Recall/SSSS skills) and `ensureDefaultIgnores` maintain a managed block in `.openwikiignore`; any path the existing wiki cites as `repo://` evidence (`citedPaths`) is left out of that block (`effectiveIgnores`).
- **Due check.** `isDue` returns not-due for excluded or non-git projects and for a project whose job is not yet collected (`.refresh-started.json` without `collectedAt`). It never makes a project due when `generationMode` is `init` (no finished wiki, or an unfinished creation): reports say `no-wiki` and point to `openwiki generate --repo <name>`, even with `--force`. Otherwise `--force` makes it due; else a stale project is due unless an attempt began within the 6-hour interval (`DEFAULT_LOCK_MS`). A job Metaharness refused before launch is not an attempt (`lastAttemptStart`).

## Wiki Jobs

[src/jobs.mjs](../../src/jobs.mjs) runs wiki generation as background Metaharness jobs, because a wiki update outlasts the 10 minutes a scheduled task may run. The scheduled run only starts jobs and, on a later run, collects results.

- **Start.** `startJob` runs `total-recall meta-harness route <prompt> --execute --background --cwd <repo> --timeout-ms <n> --json`, adding `--max-tokens 3000000` (`UPDATE_JOB_MAX_TOKENS`) for updates. It names no harness or model, and records the job in `openwiki/.refresh-started.json` (`startedAt`, `sourceCommit`, `mode`, `job`, `log`). `buildJobPrompt` states the page rules (write only under `openwiki/`, front matter with `title` and `description`, cite sources, no commits) and lists the effective ignores.
- **State.** `jobState` reads the job log: the last JSON line with a boolean `ok` is the result (`finished`); otherwise a live pid means `running`, else `lost`.
- **Budget.** `breakerHeadroom` runs `meta-harness alerts check --dry-run --json` and returns how many update jobs fit in the hourly token budget (`maxHourlyTokenBurn` minus `tokens1h`, divided by 3,000,000), or reports an open circuit breaker. `refresh --apply` limits new jobs to that headroom.
- **Acceptance.** `acceptJobCommit` diffs the job's commit against the recorded source commit and rejects: no changed file, any change outside `openwiki/`, deleted `.md` pages in an update, no changed page, pages without `title` and `description` front matter (`hasFrontMatter`), a new wiki without `openwiki/quickstart.md`, and uncommitted local edits to the job's pages. Accepted files are restored into the working tree (`git restore --source=<commit>`).
- **Collect.** `collectJob` writes `.refresh-attempt.json` and updates `.refresh-started.json`. Actions are `running`, `not-started` (Metaharness refused at launch; not counted as an attempt, queued entry cancelled), `failed`, `refreshed` (including an update that wrote nothing) and `initialized`. On success it writes `.last-update.json` and `.generation.json`, removes `.run.json`, deletes the job's branch locally and on `origin`, and `commitWiki` commits exactly the job's pages plus the marker files.
- **Diagnostics.** [src/refresh-diagnostics.mjs](../../src/refresh-diagnostics.mjs) (`refresh --diagnostics [--slot <local-minute>]`) reads `plugin.task_run` events for the `auto-refresh` command and each project's `.refresh-attempt.json`.

The former upstream watcher (`src/upstream-watcher.mjs`), provider-key resolution, the `token` subcommand and the bundled `vendor/openwiki.mjs` generator were removed in 0.5.0; nothing in the current source replaces them.

## Bootstrap

[src/bootstrap.mjs](../../src/bootstrap.mjs) is the create-only documentation bootstrap. It requires absolute `--brain` and optional `--project-root` paths, rejects symlinked or non-directory targets, validates every destination before writing anything, and copies each template with `COPYFILE_EXCL` so existing pages are preserved. `--dry-run` reports planned pages without touching disk.

## Related Pages

- [Mesh Vaults](../integrations/mesh-vaults.md)
- [Documentation Generation](../workflows/documentation-generation.md)
