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

## Action Log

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
