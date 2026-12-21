# OPENWIKI_UPSTREAM_WATCHER — Development Plan

## Direct `ai-models` diff-refresh & schedule alignment (2026-12-20)

- [x] Align stale `"nightly"` wording across `plugin.json`, `cli.mjs`, `README.md`, and `skills/openwiki/SKILL.md` with the actual weekly schedule (`0 4 * * 0`, Sundays at 04:00).
- [x] Confirmed `timeout_ms` budget mismatch (`anti-patterns-107e6595`) is **already resolved in `0.5.9`**: `refresh` / `auto-refresh` now dispatch asynchronously via `meta-harness orchestrate --execute --background --timeout-ms <config.timeout_ms>` with concurrency slots (`cli.mjs:122–160`), no `task timeout_ms - 60s` gate.
- [x] Implemented direct `ai-models infer` diff-refresh runner (`src/ai-models-refresh.mjs`, `cli.mjs` `--engine ai-models|meta-harness`, `test/ai-models-refresh.test.mjs`, updated `test/no-model-setting.test.mjs`): reads non-automated git diff + existing `openwiki/*.md` pages, calls `total-recall ai-models infer` (`openwiki/refresh` profile, `toolFree: true`), validates strict `openwiki/*.md` paths & YAML front matter, and updates `.generation.json` / `.last-update.json`. All **108/108** tests pass.
- [x] Fixed remaining `"nightly"` string in `src/refresh.mjs`.
- [ ] Re-verify `openwiki: auto-refresh` on `cloud.mesh.ultrachat.app` after configuring the `openwiki/refresh` profile on Cloud and deploying the updated `ai-models` + `openwiki` checkouts.

## Repository planner completion

Build the completion middleware from the maintained source with the owner bundler. Run the package gate and verify that the configured model replaces the interrupted overscoped queue, refreshes existing pages, and records success on the selected node.

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02

---

Close watcher A-001/A-002 before accepting the upstream screen: verify unavailable upstream, rejected dispatcher and partially failed propagation. Exercise check-only and dry-run scope, then record selected-node execution on an authorized test target.

## Phase 1: Pure Capability Brick Extensions

FLEET-01: reproduce thrown/rejected/malformed alert results and failed/partial propagation; validate accepted owner receipts, aggregate watcher results and retain successful-state boundaries. Cover missing selected repo, registry/key errors, check-only conflicts, async refresh results and real CLI nonzero exits with isolated boundary fixtures. Run focused watcher tests and the package suite; leave live sends, generation and selected-node receipts open.
Goal: Implement zero-dependency version comparison and propagation planning logic in `capability/index.mjs`.

- Task 1.1: Implement `compareSemanticVersions(current, target)` in `capability/index.mjs`.
- Task 1.2: Implement `createPropagationPlan(options)` and `formatPropagationReceipt(receipt)` in `capability/index.mjs`.
- Task 1.3: Document new exported functions in `capability/BRICK.md`.
- Task 1.4: Add unit tests in `test/capability.test.mjs` verifying all calculation paths.

---

## Phase 2: Upstream Watcher and State Management
Goal: Author `src/upstream-watcher.mjs` with robust registry querying, state persistence, and operator announcement.

- Task 2.1: Author `fetchUpstreamRelease` supporting npm registry and GitHub releases API with timeout controls.
- Task 2.2: Author `checkUpstreamStatus` with persistent storage management.
- Task 2.3: Author `announceNewVersion` using Total Recall alert infrastructure.
- Task 2.4: Author `propagateUpdates` orchestrating fleet documentation regeneration and vault ingestion.

---

## Phase 3: Generator Resolution and CLI Subcommands
Goal: Connect dynamic version resolution and expose user commands.

- Task 3.1: Update `src/refresh.mjs` to resolve the latest known upstream version dynamically.
- Task 3.2: Expose `watch` and `propagate` in `cli.mjs`.
- Task 3.3: Declare subcommands and scheduled task in `plugin.json`.
- Task 3.4: Author comprehensive unit tests in `test/upstream-watcher.test.mjs`.

---

## Phase 4: Component Card Visualizer Update
Goal: Expose upstream version indicators on the card face.

- Task 4.1: Render upstream status pill within `ui/card.js`.
- Task 4.2: Ensure design token compliance and verify touch target dimensions.
- Task 4.3: Validate zero test regressions in `test/card-logic.test.mjs`.

---

## Phase 5: Verification and Action Log Completion
Goal: Confirm full test suite execution, validator compliance, and tracker finalization.

- Task 5.1: Execute `npm test` across all test files.
- Task 5.2: Execute `record.mjs` and confirm 25 passed checks with zero warnings.
- Task 5.3: Update action log within `OPENWIKI_UPSTREAM_WATCHER_PROJECT_TRACKER.md`.

## AUTO-REFRESH-01 — Auto-refresh succeeds and runs on every node

1. Full failure output and cause. 2. Fix the cause. 3. Non-git brain handling. 4. Prove a refresh per node.
## AUTO-REFRESH-01
1. Read all five plan files, local automation outcomes, task events and available generator logs. Record missing full output honestly.
2. Add owner diagnostics and retain complete redacted attempt output.
3. Resume the evidenced incomplete init with `--init`. Preserve `.run.json`. Validate signal, timeout and partial outcomes. Record independent provider and planning failures without inventing their missing transcripts.
4. Keep non-git personal brains outside repository generation, including force.
5. Record each successful repository generation commit and completion time. Preserve the receipt on failure and use the commit for staleness.
6. Add disposable fixtures for each behavior. Run `npm test` in this checkout. Append commands and results to the Action Log. Do not commit or push.

## REFRESH-COST-01
1. Stop: set `auto-refresh` placement to `selected-node`; reinstall; confirm `unplaced` (done 2026-11-13).
2. Record each attempt's start before the generator runs; back off interrupted runs by the refresh interval.
3. Add a dispatch budget to `refresh --apply`; pass it from `auto-refresh`.
4. Stop dispatching after a credit refusal.
5. Fixtures for each behavior; full `npm test`; reinstall; confirm `refresh` reports the interrupted repositories as held.

## REFRESH-COST-02
1. Git plugin: drop the post-commit refresh request; tests.
2. Default ignores with cited-path protection; staleness pathspecs; managed block writer; tests.
3. No hardcoded model: config defaults null; explicit error; set the Mac mini's config after checking current OpenRouter prices.
4. Default repository concurrency 2.
5. Nightly schedule and `openwiki schedule` placement command; select the Mac mini, where the checkouts live.
6. portfolio-site session-start hook ingests only.
7. Full suites; reinstall both plugins; verify placement, report and a commit that starts nothing; push.

## REFRESH-COST-03
1. Config `exclude` list that survives `config set` and `config reset`.
2. `readProjects` marks excluded roots; `isDue` never makes an excluded project or one without a finished wiki due, `--force` included.
3. `refresh` reports `excluded` and `no-wiki`; `propagate` skips both; `generate` refuses excluded roots.
4. `openwiki exclude` command and manifest entry; version 0.4.0.
5. Tests: refresh never creates, excluded never refreshed, registry marking, the command, generate refusal, propagation filter.
6. On the Mac mini: exclude the upstream clones, forks and the deepseek-harness clone. Unregister the backups, the test probe and the hermes-agent and pi clones from Total Recall. Remove what registration wrote into hermes-agent and pi.

### Nov. 17 automation incident

Add the watch placement flag and manifest contract. Select the Mac mini, exercise the watcher and verify scope on all reachable installs.

## REFRESH-JOBS-01
1. Metaharness: local background dispatch up to 90 minutes (done, MH-BACKGROUND-LENGTH).
2. ai-models profile `openwiki/wiki`: openai gpt-6.2-sol (codex) with anthropic claude-sonnet-5-5 (claude) fallback, both verified live (done).
3. `src/jobs.mjs`: runner resolution, prompt, dispatch, state, collection with validation; tests with injected command runners and a real disposable git repository.
4. `refreshCommand`, `auto-refresh`, `generate` on jobs; `isDue` running state.
5. Delete the generator, `token`, provider config, `secrets`, the upstream watcher and its task, UI chunks and their tests; update SKILL.md, the quick start and the panel.
6. Full `npm test`, `code-quality-check --tier remote`, install, one real refresh of one wiki end to end, then the nightly run; push; propagate to the mesh.

## REFRESH-BREAKER-01
1. Not-started collection and `lastAttemptStart`. 2. Breaker headroom before dispatch. 3. Tests. 4. Commit with the 3M update-job cap; gate; install; collect the four refused jobs; push; propagate.

## REFRESH-UNPINNED-01
1. Route without harness or model in `startJob`; collection reads the route result. 2. Remove the runner from refresh, generate and schedule. 3. Tests. 4. Delete the `openwiki/wiki` profile. 5. Gate, install, push, propagate.
