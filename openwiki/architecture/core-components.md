---
type: architecture
title: Core Architecture Components
description: Key components and their interactions in the system architecture.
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
  - id: openwiki-source-405b77c64382ed9782b86c5a
    resource: repo://src/upstream-watcher.mjs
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

[src/config.mjs](../../src/config.mjs) owns the persistent generator settings that every other component reads: provider, model, fallback model, `max_tokens`, `timeout_ms`, and the `exclude` list of repository roots that refresh must never touch.

- **Location resolution.** `resolveConfigPath` prefers an explicit `configPath`, then `OPENWIKI_CONFIG_PATH`, then `~/.agent/skills/total-recall/config/openwiki.json`.
- **Load is total, never throwing.** `loadOpenWikiConfig` merges the file over `DEFAULT_OPENWIKI_CONFIG` (`provider: 'openrouter'`, no model), coerces out-of-range `max_tokens` (512–131072) and `timeout_ms` (30000–1800000) back to defaults, and returns defaults when the file is missing, unparseable, or not an object. `exclude` is normalized to absolute, de-duplicated, sorted roots, and non-absolute entries are dropped.
- **No default model is intentional.** The module documents that a fixed default goes stale and prices move; a refresh without a configured model stops before calling a provider.
- **Writes are validated and atomic.** `saveOpenWikiConfig` clamps numeric ranges, rejects providers outside `openrouter | google | custom`, and writes through a temp file plus `rename`. `setOpenWikiConfigValue` rejects unknown keys and non-integer numerics; `resetOpenWikiConfig` restores defaults while deliberately preserving `exclude` so a reset does not drag clones and backups back into a paid refresh.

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

## Refresh and Generation Driver

[src/refresh.mjs](../../src/refresh.mjs) is the fleet refresh driver: it reads the project registry, decides per project whether a refresh is due, resolves credentials and a generator, and invokes the `openwiki` CLI. It is the module that owns the "pages are a projection, not canonical memory" contract.

- **Registry and exclusion.** `readProjects` reads `~/.agent/skills/total-recall/config/project-registry.json`, de-duplicates by resolved root, and marks projects whose root is in the config `exclude` list.
- **Staleness.** `staleness` compares the git HEAD against the generation receipt (`openwiki/.generation.json`, falling back to the `.last-update.json` marker), counts commits outside `openwiki/` excluding ignored paths, and subtracts commits that only change version strings in `package.json`. It marks a project stale when the marker is absent, the count is unknown, commits remain, or the run state is interrupted. `generationMode` resumes an unfinished `init` as `init` and otherwise returns `update` when pages exist.
- **Ignores.** `DEFAULT_IGNORES` and `ensureDefaultIgnores` maintain a managed block in `.openwikiignore` for paths Total Recall rewrites on every release; any path the existing wiki cites as evidence is filtered out of that block so OpenWiki never refuses a run over its own citation.
- **Credential and generator resolution.** `resolveKey` tries `auth secret get` then `secret get` across provider-appropriate key names and reports failure instead of refreshing without a key. `resolveGenerator` prefers the bundled `vendor/openwiki.mjs`, then local `node_modules/.bin`, then `PATH`, then the npx cache, and only then network `npx`.
- **Invocation and verification.** `buildGeneratorInvocation` refuses to run without a configured model and injects provider-specific env (`GOOGLE_API_KEY`/`GEMINI_API_KEY` or `OPENROUTER_API_KEY`, plus token and timeout settings). Because the marker advances when generation *begins*, `pagesWritten` compares page bytes before and after so success is judged by pages actually rewritten; `CREDIT_REFUSAL` and `redact` handle provider credit refusals and secret scrubbing in receipts.

## Upstream Watcher

[src/upstream-watcher.mjs](../../src/upstream-watcher.mjs) watches the upstream OpenWiki package and coordinates fleet propagation. It treats observation, announcement, and propagation as three separate outcomes.

- **Observation.** `fetchUpstreamRelease` queries the npm registry first and falls back to the GitHub Releases API; `checkUpstreamStatus` compares the result against the recorded version with `compareSemanticVersions`.
- **Persistent state.** `readUpstreamState`/`saveUpstreamState` keep `currentRecordedVersion`, `latestKnownVersion`, `lastCheckedAt`, `lastPropagatedAt`, and up to 20 `announcements` in `openwiki-upstream.json` (overridable via `TR_PLUGIN_STATE_DIR` or `statePath`), written atomically. The baseline version comes from the bundled `vendor/build.json`.
- **Announcement.** `announceNewVersion` sends an alert with a stable `eventId` (`openwiki-release-<version>`) and only records the announcement when every channel returns `accepted` or `duplicate`; the docstring is explicit that an accepted receipt is not delivery proof.
- **Propagation.** `propagateUpdates` filters to non-excluded projects whose `generationMode` is `update`, resolves one credential, refreshes each project, and stops early with a `deferred` reason after a credit refusal. It only advances `currentRecordedVersion` when every eligible project was updated, and returns a propagation receipt. `watchUpstream` ties the three stages together with `checkOnly`, `announce`, and `propagate` switches.

## Bootstrap

[src/bootstrap.mjs](../../src/bootstrap.mjs) is the create-only documentation bootstrap. It requires absolute `--brain` and optional `--project-root` paths, rejects symlinked or non-directory targets, validates every destination before writing anything, and copies each template with `COPYFILE_EXCL` so existing pages are preserved. `--dry-run` reports planned pages without touching disk.

## Related Pages

- [Mesh Vaults](../integrations/mesh-vaults.md)
<!-- openwiki: broken internal link [../workflows/document-generation.md] file "../workflows/document-generation.md" does not exist. Fix the href or restore the target, then delete this comment. -->
- [Document Generation](../workflows/document-generation.md)
