# OPENWIKI_UPSTREAM_WATCHER — Architecture Specification

## Direct `ai-models` diff-refresh design (2026-12-20)

Scheduled `auto-refresh` (weekly Sundays at 04:00, `0 4 * * 0`) only updates existing stale wikis — it skips up-to-date repos, excluded repos, and repos without an initial wiki. Today it dispatches a full Metaharness coding-agent job per stale repo, which blocks whenever Metaharness is paused and is heavier than needed for incremental doc updates.

Target design:
- **Incremental refreshes via `ai-models`:** compute the non-automated git diff since the wiki's generation marker, pass only that diff plus the affected `openwiki/` markdown pages to an `ai-models` profile, validate front matter (`title`/`description`) and `openwiki/`-only scope, commit, and re-index. Works even when Metaharness is paused, with lower cost and latency.
- **Full harness reserved for bootstrapping:** use `meta-harness` only for initial full-repo wiki generation (`generate --repo <name>` when no wiki exists yet).
- **Schedule wording alignment:** manifest, CLI, README, and skill now consistently describe `auto-refresh` as **weekly (Sundays at 04:00)** matching `0 4 * * 0`.

## Repository planner completion

The owner bundle applies worker middleware at build time. Discovery keeps the existing filesystem permissions. After exploration, the planner must use `submit_plan`, and page workers can draft and submit through existing tools. Refresh mode validates plans against the initial factual pages and replans any incompatible interrupted queue through the native checkpoint lifecycle.

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02

---

Upstream release observation, alert-owner receipt and per-project propagation receipt are separate inputs to the CLI status. Persist a sent record only after the alert owner reports success; propagate partial failure through the host without discarding individual project outcomes.

## 1. System Overview

FLEET-01 adds checked alert-owner subprocess results and explicit accepted-channel validation before persisting announcement state. Watch orchestration aggregates every requested outcome into `ok`; the CLI maps that to `process.exitCode`. Propagation retains per-project failures, awaits refresh results and advances successful version/time only on a complete outcome. Tests inject boundaries and run the executable CLI in disposable state; injected receipts are never evidence of live delivery.

The Upstream Watcher establishes an autonomous synchronization pipeline between the upstream open-source OpenWiki package (`langchain-ai/openwiki`) and local registered projects.

```
+--------------------------------------------------------------------+
| Upstream Sources: npm Registry & GitHub API                        |
+--------------------------------------------------------------------+
                               | (HTTP GET / JSON)
                               v
+--------------------------------------------------------------------+
| src/upstream-watcher.mjs: fetchUpstreamRelease & checkStatus       |
+--------------------------------------------------------------------+
                               |
              +----------------+----------------+
              |                                 |
              v                                 v
+-----------------------------+   +----------------------------------+
| Operator Alerts Dispatcher  |   | Persistent State:                |
| total-recall alerts send    |   | openwiki-upstream.json           |
+-----------------------------+   +----------------------------------+
                                                |
                                                v
+--------------------------------------------------------------------+
| Fleet Propagation Coordinator (src/upstream-watcher.mjs)           |
+--------------------------------------------------------------------+
                               |
         +---------------------+---------------------+
         |                                           |
         v                                           v
+---------------------------------+   +------------------------------+
| Generator Ingestion & Refresh   |   | Knowledge Graph Ingestion    |
| (openwiki refresh --apply)      |   | (openwiki ingest)            |
+---------------------------------+   +------------------------------+
```

---

## 2. Core Modules and Contracts

### `src/upstream-watcher.mjs`
- `fetchUpstreamRelease(options)`: Fetches package metadata from `https://registry.npmjs.org/openwiki/latest` with fallback to GitHub releases API.
- `checkUpstreamStatus(options)`: Reads persistent state, compares recorded version against upstream, and computes delta.
- `announceNewVersion(options)`: Dispatches structured operator alert with release notes URL and increment summary.
- `propagateUpdates(options)`: Iterates through registered repositories, re-generates markdown pages, and ingests content into knowledge stores.

### `src/refresh.mjs`
- `resolveGenerator(options)`: Updated to utilize the dynamically resolved latest version rather than a static string.

### `capability/index.mjs`
- `compareSemanticVersions(current, target)`: Pure semantic version analyzer returning positive, zero, or negative integer.
- `createPropagationPlan(options)`: Pure planner calculating target projects, required actions, and safety boundaries.
- `formatPropagationReceipt(receipt)`: Pure formatter generating standardized audit records.

---

## 3. Storage and State Isolation

- Persistent upstream metadata resides at `~/.agent/skills/total-recall/config/openwiki-upstream.json`.
- When custom paths are provided, state respects `TR_PLUGIN_STATE_DIR`.
- No sensitive API credentials or authorization tokens are stored within state documents.

## AUTO-REFRESH-01 — Auto-refresh succeeds and runs on every node

Read the full failed output; fix the failing repositories at source; separate non-git brains; record generation commit and time per repository.
## AUTO-REFRESH-01
The refresh owner provides a read-only diagnostics mode. It reads task events through Total Recall's event service and reads local generator logs. Each generation attempt retains redacted stdout, stderr, exit code and signal in `openwiki/.refresh-attempt.json`. A separate `openwiki/.generation.json` stores the successfully generated source commit and completion time. Failed attempts never advance that receipt. Staleness uses the recorded commit range when available and retains the legacy time fallback. A non-git entry returns an explicit skip before credential resolution or generation. The CLI lists skips before failures, so the task output tail shows the failures. Synchronous and asynchronous execution share outcome validation and receipt persistence.
`generationMode` reads the durable run mode before choosing the command. An unfinished init resumes as init. The driver never deletes the queue. Interrupted attempts remain due even during the recent-run interval. Diagnostics defaults to the latest task event and accepts `--slot <local-minute>` for a retained event. It uses the running host's `TR_PACKAGE_ROOT`, or the development package when run in this checkout.

## REFRESH-COST-01
`auto-refresh` declares `placement: selected-node`; the Automations scheduler keeps it idle until a node is selected. Each generation writes `openwiki/.refresh-started.json` (`{startedAt, sourceCommit}`) before the generator starts, so an attempt killed by the task runner still leaves a time. `isDue` treats an interrupted run as due only when its last start is older than the refresh interval; this replaces "interrupted attempts remain due even during the recent-run interval". `refresh --apply` accepts `--budget-ms <n>` and dispatches no new generation when the remaining budget is shorter than the configured generation `timeout_ms`; `auto-refresh` passes a budget 60 s below its task timeout. A result whose reason reports a 402 or insufficient credits stops the dispatch of further projects.

## REFRESH-COST-02
`src/refresh.mjs` owns `DEFAULT_IGNORES` (lockfiles at any depth; root instruction surfaces; root `.agent/skills/{total-recall,ssss}/` and `.claude/skills/{total-recall,ssss}/`). `effectiveIgnores(root)` removes any default that matches a path cited by `openwiki/.claims/**`. `ensureDefaultIgnores(root)` writes them as a delimited managed block in `.openwikiignore`, preserving other lines, before the generator starts. `staleness` adds the same paths as git exclude pathspecs, so commits that touch only them are not changes. `buildGeneratorInvocation` has no model default and throws when none is configured; `refresh --apply` checks the model before dispatch. Default `--concurrency` is 2. `auto-refresh` runs at `20 1-5 * * *` with `placement: selected-node`; `openwiki schedule [--node <node>|--off]` sets `task_nodes['auto-refresh']` in the plugin record. The git plugin no longer requests a refresh after commits.
## REFRESH-COST-03
`src/config.mjs` adds `exclude`, a sorted list of absolute roots that every save preserves (`normalizeExclude`, `setExcludedRoots`; `resetOpenWikiConfig` keeps it). `readProjects({ exclude })` marks each project `excluded` (default list from config). `isDue` returns `{ excluded: true }` before any git work, and `{ uninitialized: true, reason: NO_WIKI }` whenever `generationMode(root) === 'init'`, before `--force` is considered. `refreshCommand` reports these as `excluded` and `no-wiki` and counts `excluded`. `propagateUpdates` keeps only `!excluded && generationMode === 'update'`. `generateWiki` refuses an excluded root. The CLI's `excludeCommand` resolves registered names or absolute paths. The driver (`refreshProject*`) can still run init for explicit callers.

### Nov. 17 automation incident

Use the existing Automations selected-node contract, keyed by task command in the OpenWiki plugin record. The alert owner continues to verify receipts.

## REFRESH-JOBS-01
`src/jobs.mjs` owns the job lifecycle. `resolveRunner()` reads `ai-models profile get --app openwiki --use wiki` and returns the first target `ai-models validate --harness <agent>` accepts. `startJob(project, {mode, runner, timeoutMs})` writes the managed `.openwikiignore` block, builds the prompt (mode, commit range since `.generation.json`, ignore list, page rules), runs `meta-harness dispatch --stdin --background --json` with `permissions.write`, `timeoutMs` = config `timeout_ms` (default 1800000) and `questionTimeoutMs` 60000, and records `{startedAt, sourceCommit, mode, job, log, agent, model}` in `openwiki/.refresh-started.json`. `jobState(log)` is `running` while the job log has no final `ok` line. `collectJob(project)` validates the branch commit (changed paths under `openwiki/`, front matter, no deleted page in update mode), refuses if the checkout has uncommitted page edits, restores the changed files with `git restore --source=<commit> --worktree`, writes the markers, commits only those paths with `commit --only -- <paths>` (`commitWiki`) and deletes the branch; a failed job's branch with no commit of its own is deleted too. `isDue` reports a project with an uncollected job as `running`. `refreshCommand` is collect → select → dispatch; `--budget-ms` is gone. `config.mjs` keeps only `timeout_ms` and `exclude`.

## REFRESH-BREAKER-01
`jobs.mjs` `breakerHeadroom()` parses the breaker block (`tripped`, `metrics.tokens1h`, `limits.maxHourlyTokenBurn`) and returns `{tripped, reasons, slots}`; an unreadable answer returns null and dispatch's own admission decides. `collectJob` maps `launchPrevented` results to `not-started` (attempt action `not-started`, started record `notStarted: true`); `lastAttemptStart` ignores both. `refreshCommand` lets a not-started project fall through to selection and limits new jobs by `min(concurrency − running, breaker slots)`.

## REFRESH-UNPINNED-01
`resolveRunner`, `PROFILE`, `NO_PROFILE` and `HARNESS_FOR_PROVIDER` are removed. `startJob` runs route as above and records `{startedAt, sourceCommit, mode, job, log}`; `collectJob` reads the route result's `branch`, `commit` and `harness`, and treats a result whose attempts were all launch-prevented as not started. `refresh`, `generate` and `schedule` no longer resolve a runner.
