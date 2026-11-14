# OPENWIKI_UPSTREAM_WATCHER — Project Tracker

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02
> **Based on Plan**: `OPENWIKI_UPSTREAM_WATCHER_DEVELOPMENT_PLAN.md`

---

## ✅ Phase 0: Audit & Baseline Verification
Goal: Establish verified baseline and complete comprehensive repository audit.

- [x] Complete comprehensive audit covering findings F-001 through F-004 in [OPENWIKI_UPSTREAM_WATCHER_AUDIT.md](OPENWIKI_UPSTREAM_WATCHER_AUDIT.md)
- [x] Record initial commit hash (`6fefe14`) and inventory baseline

---

## ✅ Phase 1: Pure Capability Brick Extensions
Goal: Implement zero-dependency version comparison and propagation planning logic.

- [x] Implement `compareSemanticVersions(current, target)` in `capability/index.mjs`
- [x] Implement `createPropagationPlan(options)` and `formatPropagationReceipt(receipt)` in `capability/index.mjs`
- [x] Document new exported functions in `capability/BRICK.md`
- [x] Add unit tests in `test/capability.test.mjs` verifying all calculation paths

---

## ✅ Phase 2: Upstream Watcher and State Management
Goal: Author `src/upstream-watcher.mjs` with robust registry querying, state persistence, and operator announcement.

- [x] Author `fetchUpstreamRelease` supporting npm registry and GitHub releases API with timeout controls
- [x] Author `checkUpstreamStatus` with persistent storage management
- [x] Author `announceNewVersion` using Total Recall alert infrastructure
- [x] Author `propagateUpdates` orchestrating fleet documentation regeneration and vault ingestion

---

## ✅ Phase 3: Generator Resolution and CLI Subcommands
Goal: Connect dynamic version resolution and expose user commands.

- [x] Update `src/refresh.mjs` to resolve the latest known upstream version dynamically
- [x] Expose `watch` and `propagate` in `cli.mjs`
- [x] Declare subcommands and scheduled task in `plugin.json`
- [x] Author comprehensive unit tests in `test/upstream-watcher.test.mjs`

---

## ✅ Phase 4: Component Card Visualizer Update
Goal: Expose upstream version indicators on the card face.

- [x] Render upstream status pill within `ui/card.js`
- [x] Ensure design token compliance and verify touch target dimensions
- [x] Validate zero test regressions in `test/card-logic.test.mjs`

---

## ⏳ Phase 5: Verification and Action Log Completion
Goal: Confirm full test suite execution, validator compliance, and tracker finalization.

- [x] Execute `npm test` across all test files (39 passed, 0 failed)
- [x] Execute `record.mjs` and confirm 25 passed checks with zero warnings
- [x] Execute `record.mjs --scaffold` and confirm 8 passed checks with zero warnings
- [ ] Update action log within `OPENWIKI_UPSTREAM_WATCHER_PROJECT_TRACKER.md`

---

## Capability acceptance

- [ ] Close A-001/A-002: prove alert result and per-project propagation failure before accepting the watcher screen; verify the selected-node job receipt.

## AUTO-REFRESH-01 — Auto-refresh succeeds and runs on every node
- [ ] Full failure output read and cause recorded
- [ ] Cause fixed
- [ ] Non-git brains handled separately
- [ ] Refresh proven on each node

## REFRESH-BUDGET-01 — A refresh never sends an oversized prompt

- [x] Cause found: uncapped changed-path windows in the headless planner prompt (audit, 2026-11-09). total-recall `.openwikiignore` added.
- [ ] Measure update windows before the generator starts; stop with an explicit error above a budget, naming each window's path count and size.

## REFRESH-COST-01 — Scheduled refresh spends only on runs that can finish

- [x] Spend measured per key and model; cause found (audit, 2026-11-13)
- [x] Reversible stop: `auto-refresh` placement `selected-node`, idle on every node
- [x] Attempt start recorded before the generator runs; interrupted runs back off by the refresh interval
- [x] Dispatch budget below the task timeout; `auto-refresh` passes it
- [x] Credit refusal (402) stops the remaining queue
- [x] Full `npm test` (95/95); reinstalled; installed copy carries the fix and `unplaced` task
- [ ] Greg chooses whether a node runs the scheduled refresh again, and on which key/budget

## Action Log

### AUTO-REFRESH-01

- [x] Read full available failure evidence and record the cause or missing evidence.
- [x] Repair refresh failure reporting and retain complete redacted attempt logs.
- [x] Separate non-git brains and preserve per-repository generation commit and time.
- [x] Pass fixture specs and the full package suite.

Live provider and planning outcomes remain unverified. This checkout repair does not install the plugin or regenerate other repositories. See the audit for the missing legacy output and the separate recorded errors.

### FLEET-01 owner execution

- [ ] Repair false announcement success and test accepted/rejected owner receipts.
- [ ] Propagate watcher/partial fleet failures to JSON and nonzero exit without advancing successful state.
- [ ] Verify isolated owner suites; retain actual alert delivery, provider generation and selected-node receipts as live gates.

| Timestamp | Actor | Action | Outcome | Evidence |
|---|---|---|---|---|
| 2026-11-02T20:54:00Z | Antigravity | Author comprehensive five-file project specification suite | Complete audit, PRD, architecture, plan, and tracker created | `docs/projects/in-progress/OPENWIKI_UPSTREAM_WATCHER/` |
| 2026-11-02T20:56:00Z | Antigravity | Extract semantic version comparison and propagation planner capability brick | Zero-dependency pure functions exported and documented | `capability/index.mjs`, `capability/BRICK.md` |
| 2026-11-02T20:57:00Z | Antigravity | Implement upstream watcher and fleet propagation engine | npm registry and GitHub API release surveillance operational | `src/upstream-watcher.mjs`, `src/refresh.mjs` |
| 2026-11-02T20:58:00Z | Antigravity | Author unit test suite for upstream watcher operations | 6 comprehensive unit tests passing cleanly | `test/upstream-watcher.test.mjs` |
| 2026-11-02T20:59:00Z | Antigravity | Wire CLI subcommands, scheduled background task, and card face visualizer | `watch` and `propagate` subcommands active; 39 unit tests pass | `cli.mjs`, `plugin.json`, `ui/card.js` |
| 2026-11-02T21:00:40Z | Antigravity | Execute upstream watch release surveillance and operator alert | Discovered upstream `v0.7.3` release and dispatched announcement | `total-recall alerts log` |
| 2026-11-05T22:30:48Z | Codex | Reconciled capability-first watcher requirements | 6/6 isolated watcher tests; false-success alert and propagation paths found in source | [Audit](OPENWIKI_UPSTREAM_WATCHER_AUDIT.md) |
| 2026-11-05 | Codex FLEET-01 | Read five-file owner plans, watcher/CLI source and alert-owner receipt contract; documented repair before source changes | Baseline and owner-only scope recorded; no live alerts or propagation | [Audit](OPENWIKI_UPSTREAM_WATCHER_AUDIT.md), [Plan](OPENWIKI_UPSTREAM_WATCHER_DEVELOPMENT_PLAN.md) |
| 2026-11-05T23:47Z | Codex | Verify watcher failure and idempotency against the Alerts owner's accepted/duplicate event contract | Owner suite 64/64. Mismatched event receipts fail, prior accepted alerts are retained on retry, and partial propagation is reported as incomplete. Live delivery and recurring readback remain open. | `npm test`, `test/upstream-watcher.test.mjs` |
- `2026-11-09T21:50Z` — Claude Code (Opus 5.5), Mac mini. AUTO-REFRESH-01 added from the Total Recall unused-features audit (core TOTAL_RECALL_LAUNCH_PLAN/evidence/unused-features-2026-11-09.md) and Greg's review. Audit, PRD, architecture, plan and tracker written. No code yet.
| 2026-11-09T20:48Z | Codex AUTO-REFRESH-01 | Read five plans, owner CLI and refresh source; inspect shared readiness, local automation events and daemon log | Runtime ready. Latest auto-refresh failed with exit 1. Only the bounded output tail is retained. Added the absent item to all five files before source changes. No external state changed. | `total-recall context`, `startup check --json`, `plugin info openwiki`, `automations list/show --local`, `openwiki refresh --json`; daemon log line 22880 |
| 2026-11-09T20:49Z | Codex AUTO-REFRESH-01 | Add owner read-only diagnostics and inspect complete retained task events through Total Recall's event service | Slot `2026-11-09T13:30` proves four init/update mismatches, two planning failures and provider `context_length_exceeded`. Slot `2026-11-08T17:00` confirms repeated mismatches. Full legacy generator output was not retained; no log was found for the 69 registry entries. | `node cli.mjs refresh --diagnostics --repo total-recall --slot <slot> --json`; `src/refresh-diagnostics.mjs` |
| 2026-11-09T20:50Z | Codex AUTO-REFRESH-01 | Repair mode selection, queue preservation, failure status, non-git force scope and generation receipts | Both runners resume init and retain progress. Failure, signal, timeout and partial paths preserve the successful commit/time, including when init replaces the receipt file. New attempts retain full redacted output. CLI keeps failures at the end and continues after a project throws. | `src/refresh.mjs`, `cli.mjs`, `test/auto-refresh.test.mjs`; first focused run 31/31 |
| 2026-11-09T20:52Z | Codex AUTO-REFRESH-01 | Check read-only results and configured gates | Affected repository reports `due`, mode `init`, reason `resume incomplete generation`. Forced Career reports one skip and zero due. Code-quality config is null and the configured gate list is empty; no gate was invented. | `node cli.mjs refresh --repo tr-plugin-dsh --json`; `node cli.mjs refresh --repo Career --force --json`; `total-recall code-quality config get --json`; `code-quality gate list --json` |
| 2026-11-09T20:54Z | Codex AUTO-REFRESH-01 | Record errors outside the repaired driver boundary | Provider context limits and planner `submit_plan` failures need the missing full request/transcript or an authorized live run to establish their cause. The independent targeted `generateWiki` path also omits `--update` and `-p` for existing pages (`src/generate.mjs:102–109`); it was not changed. The generic logs API returned HTTP 403 for scope `health:read`; owner event access succeeded. | Complete retained event above; `src/generate.mjs`; `total-recall api logs list system` |
| 2026-11-09T20:55:06Z | Codex AUTO-REFRESH-01 | Run final full package suite in this checkout with disposable HOME, config and plugin state; inspect diff | `npm test`: 84 passed, zero failed, exit 0. Includes real fixture child completion and SIGTERM, saved queue resume, forced non-git skip, separate generation receipts and full output over 64 KiB. Fixtures and wrapper HOME removed. `total-recall git diff --check` passed. All owned commands ended. Ticked only the tested AUTO-REFRESH-01 items. No commit, push, install, send or live generation. | `test/auto-refresh.test.mjs`; full suite process exit 0, 2.81 seconds |
| 2026-11-10T03:55Z | Claude Code (Opus 5.5) | Find the cause of oversized refresh prompts | total-recall refresh: 402 no credits on a 529,108-byte planner request; four uncapped changed-path windows (512 KB). Fixed by total-recall `.openwikiignore`; REFRESH-BUDGET-01 guard opened. OpenRouter credits need Greg. | `total-recall/openwiki/.refresh-attempt.json`; vendor `YCh`, `_ti`, `VNu` |
| 2026-11-13T22:59Z | Claude Code (Opus 5.5), Mac mini | REFRESH-COST-01: measure OpenRouter spend per key/model; stop the scheduled refresh | Shared key $6.93 on 11-12 (2,816 `deepseek/deepseek-chat` calls) plus $2.97 on 11-13; no Opus anywhere; balance -$0.23. `auto-refresh` placement set to `selected-node`, reinstalled; `automations list --local` reports `unplaced`. | `/api/v1/activity?api_key_hash=…`, `/api/v1/keys`, `/api/v1/credits` with OPENROUTER_MANAGEMENT_KEY; `plugin install --replace` |
| 2026-11-13T23:05Z | Claude Code (Opus 5.5), Mac mini | REFRESH-COST-01: fix the retry loop at source | `.refresh-started.json` written before each generator run; `isDue` holds every retry (interrupted, failed init, stale) for the 6 h interval from the latest attempt; `refresh --apply --budget-ms` starts no generation that cannot finish; `auto-refresh` passes task timeout minus 60 s; a 402/credit refusal defers the rest of the queue. `npm test` 95/95, exit 0, disposable HOME. Reinstalled (manifest arg renamed `budgetMs` after the loader refused `budget-ms`). The 11 interrupted repositories still report due because the killed retries left no start time; each will be held after its next attempt. | `src/refresh.mjs`, `cli.mjs`, `plugin.json`, `test/auto-refresh.test.mjs` |
