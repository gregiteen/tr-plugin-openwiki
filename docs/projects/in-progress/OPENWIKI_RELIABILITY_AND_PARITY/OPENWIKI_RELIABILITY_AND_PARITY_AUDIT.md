# OpenWiki Reliability, Quality & Parity — Audit Document

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`  
**Target Repository**: `/Users/gregoryiteen/github/tr-plugin-openwiki` (`tr-plugin-openwiki@0.2.0`)  
**Audit Date**: 2026-11-13  
**Baseline**: `npm test` passes 95/95 tests in 2.59s.

## 1. Executive Summary

An end-to-end source audit of `tr-plugin-openwiki` across generation/refresh, retrieval/search/graph/lint, native UI panel, and upstream watcher/propagation identified concrete parity gaps, false-positive bugs, and cost/reliability risks.

## 2. Verified Findings

### 2.1 Generation, Refresh & Cost Control (`src/generate.mjs`, `src/refresh.mjs`, `cli.mjs`)
1. **Headless & model routing mismatch in `src/generate.mjs`**:
   - `refresh.mjs` passes `--init`/`--update`, `-p` (headless print mode), `--modelId <model>`, `OPENWIKI_PROVIDER`, `OPENWIKI_OPENROUTER_MAX_TOKENS`, `OPENWIKI_MAX_OUTPUT_TOKENS`, and clears `OPENAI_API_KEY`.
   - `generate.mjs` omits `-p`, `--modelId`, `OPENWIKI_PROVIDER`, `OPENWIKI_OPENROUTER_MAX_TOKENS`, `OPENWIKI_MAX_OUTPUT_TOKENS`, and does not pass `timeout` to `spawn(...)`.
2. **Credential redaction gap in `src/generate.mjs`**:
   - `refresh.mjs` redacts API keys (`key`, `Bearer ...`, `sk-...`) from child output before returning/logging errors; `generate.mjs` returns raw `stderr || stdout` on non-zero exit.
3. **Dry-run formatting bug in `cli.mjs` (`generateCommand`)**:
   - Running `total-recall openwiki generate --dry-run` without `--json` prints `Generated documentation for ... (0s) via undefined`.

### 2.2 Retrieval, Search, Graph & Lint (`src/mesh-vaults.mjs`, `src/search.mjs`, `src/graph.mjs`, `src/lint.mjs`)
4. **Inconsistent subdirectory (`nested`) discovery**:
   - `discoverAllHubs` in `src/mesh-vaults.mjs` passes `nested` to `localHubs`, but ignores `nested` when scanning `project-openwiki` and `global-vault` under `allVaults: true`.
   - `buildKnowledgeGraph` (`src/graph.mjs`) and `lintWikiHubs` (`src/lint.mjs`) never pass `nested: true`, and `searchWikiHubs` (`src/search.mjs`) only enables `nested` when `exactTerms: true`, so subdirectory pages (e.g., `openwiki/architecture/*.md`) are missed by `search`, `graph`, and `lint`.
5. **Remote `--node` broken in `src/lint.mjs`**:
   - `lintWikiHubs` passes `node` to `discoverAllHubs`, which returns remote file paths, and then calls `fs.readFileSync(hub.path)` locally (which fails or reads the wrong machine). `search.mjs` and `graph.mjs` use `execOnMeshNode` to execute remotely.
6. **Code-block false positives in `src/lint.mjs` and `src/graph.mjs`**:
   - Markdown link and wikilink regexes scan raw file text, matching examples inside fenced code blocks (```` ```...``` ````) and inline code spans (`` `...` ``), producing false-positive `broken_link` issues and bogus graph edges.
7. **Cross-repo basename collisions in `src/lint.mjs` and `src/graph.mjs`**:
   - Global `baseNameMap` / `nodeMap` keyed by bare `fileName.toLowerCase()` causes repositories sharing `README.md` or `architecture.md` to collide under `--all-vaults`. Same-repository resolution must take precedence over cross-repo basename fallback.

### 2.3 Native UI Panel (`ui/panel.js`)
8. **Missing Link Health (`lint`) integration in `ui/panel.js`**:
   - `lint` is a declared read operation in `plugin.json`, but `ui/panel.js` only exposes `hubs`, `status`, `search`, and `graph`, with no way to inspect broken links, missing titles, or health score from the panel.
   - `ui/panel.js` does not surface orphan node names when `graph` reports `orphans > 0`.

### 2.4 Upstream Watcher & Propagation (`src/upstream-watcher.mjs`)
9. **Missing 402 credit-refusal stop guard in `propagateUpdates`**:
   - `refreshCommand` (`cli.mjs`) halts remaining queue items on HTTP 402 / credit refusal, but `propagateUpdates` (`src/upstream-watcher.mjs`) continues looping over all remaining repositories after a 402 refusal.

## 3. Verification Baseline
- `npm test` in `/Users/gregoryiteen/github/tr-plugin-openwiki`: 95 passed, 0 failed.

## 2026-11-30 refresh admission audit

The scheduled owner starts and collects independent Metaharness jobs and already defers projects when its slots are occupied. The refresh request has a wall timeout but no token limit. The live incremental retry exceeded 1.7 million tokens within its first few minutes. Retain existing wiki content until acceptance.
