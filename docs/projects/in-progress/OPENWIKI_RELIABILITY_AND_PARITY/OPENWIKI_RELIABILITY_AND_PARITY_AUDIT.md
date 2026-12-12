# OpenWiki Reliability, Quality & Parity — Audit Document

## ORP-10 — December 8 incremental refresh baseline

- **ORP-10A, schedule and duplicate work.** The live placement was the Mac mini, with `20 1-5 * * *` (five daily slots). Eleven waiting documentation upgrades included two Gro CRM updates for the same source revision. One job had reached 109 attempts. Ten had quota holds and the Portfolio Site refresh had a state-lock timeout. All eleven were cancelled on request. The old schedule was unplaced to prevent re-queuing during the replacement. The five non-wiki jobs remain in the queue.
- **ORP-10B, cost and page scope.** At owner HEAD `93a96610`, `src/refresh.mjs` reads successful-generation markers and ignores maintenance-only changes, but scans commit patches for version-only changes. `src/jobs.mjs` asks the worker to discover changes across the repository and, without a generation commit, compare every page. Ordinary updates have a 3 million token ceiling. The report-only production inventory returned 82 records and dispatched no work. This baseline came from a linked checkout with pre-existing uncommitted edits. The earlier ORP-08 test receipt is historical.
- **ORP-10C, handoff.** Keep the native OpenWiki evidence provider and coordinate the consumer contract with [Total Recall's CTX-01 tracker](../../../../../total-recall/docs/projects/in-progress/TOTAL_RECALL_LAUNCH_PLAN/TOTAL_RECALL_LAUNCH_PLAN_PROJECT_TRACKER.md#ctx-01--compact-and-safe-instruction-context). Wiki statements, generated documentation and source excerpts are evidence. A refresh receipt establishes freshness only for the source revision it actually covered.

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`  
**Target Repository**: `/Users/gregoryiteen/github/tr-plugin-openwiki` (`tr-plugin-openwiki@0.2.0`)  
**Audit Date**: 2026-11-13  
**Baseline**: `npm test` passes 95/95 tests in 2.59s.

## ORP-09 — December 5 nightly refresh admission and placement

Mac mini receipt `plugin-tasks:5c49b6f3515142ff0b12` failed at its 05:20 Mountain slot. It identified 44 due repositories waiting, 16 internal Metaharness starts within 15 minutes against a limit of 15, and verification failures for existing OpenWiki jobs. The Mac mini task then appeared unplaced. The cloud inventory showed a declared refresh with an older failed receipt. These observations extend the ORP-08 scheduling investigation.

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

## 2026-12-05 Addendum: nightly auto-refresh timeout (alert `plugin-task-macmini-mesh-ultrachat-app-openwiki-auto-refresh-2026-12-04T02-20`)

**Evidence (read-only, Mac mini, 2026-12-05T00:5xZ):**
- Automation `plugin-tasks:5c49b6f3515142ff0b12` (`openwiki auto-refresh`, cron `20 1-5 * * *`, selected node `macmini.mesh.ultrachat.app`) has manifest `timeout_ms: 300000`. Its last recorded outcome is `failed`, exit 1, slot 2026-12-04T05:20.
- `openwiki refresh --json` report-only run exceeded the 120 s tool timeout and finished in the background. It reported 80 registered, 48 due, 18 without a finished wiki, 5 excluded, 8 skipped, 1 current, and dispatched nothing.
- Timing: `isDue` for `tr-plugin-openwiki` took 3.1 s. For `portfolio-site` it took 5.3 s. Both are pure reads.
- A plain `git -C <repo> rev-parse HEAD` takes 0.024 s. The same call through `total-recall git rev-parse HEAD` takes about 1.0 s.

**Root cause (source):** `src/refresh.mjs` defines `gitRun = spawnSync('total-recall', ['git', ...])`. Every read-only probe in `isGitRepo`, `staleness` and `isDue` (HEAD, last code change, commit count, and the `git log -p` patch for version-only commits) therefore starts the full Total Recall CLI. A due check costs about 3 to 5 s per repository. Across 48 due repositories the `--apply` pass spends roughly 3 to 4 minutes on due checks alone before it starts any job. Adding the per-job `startJob` re-check, `breakerHeadroom` (`meta-harness alerts check`, up to 120 s) and Metaharness route calls pushes the run past the declared 300 s task timeout. The task then fails with no job started.

**Why it is not a Metaharness or budget failure:** the breaker and token budget were not tripped by the run. The failure is wall-clock time in the plugin's own read path.

**Boundary:** `src/jobs.mjs` also defines `gitRun`, but its uses there are writes (`commit`, `branch -D`, `push --delete`, `restore`), and those keep going through `total-recall git` for identity and secret checks. Only the read-only probes in `refresh.mjs` are changed.

**Finding status:** confirmed at source. Not yet fixed when this addendum was written.
