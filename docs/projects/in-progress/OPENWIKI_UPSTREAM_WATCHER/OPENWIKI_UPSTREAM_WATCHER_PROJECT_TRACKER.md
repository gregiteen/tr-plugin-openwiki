# OPENWIKI_UPSTREAM_WATCHER — Project Tracker

## Repository planner completion

- [x] GENERATION-PLAN-01. Bound planner and writer exploration, preserve the existing outline during refresh, and replan incompatible interrupted work. On the scheduled node the configured provider replaced the 17-entry queue with four existing pages. The final pass completed the three remaining pages, retained the same outline, and recorded a successful generation receipt on November 18, 2026.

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

## REFRESH-STALL-01 — The nightly refresh does work or fails loudly (A-003, A-004, A-005)

- [x] Cause recorded: the 900 s per-wiki timeout never fits the 540 s run budget, so every repository is deferred and the run exits 0 (2026-11-29)
- [x] A run with due work that starts nothing exits 1 and names the cause; a per-wiki timeout above the run budget is refused before dispatch (`cli.mjs` refreshCommand; tests fail on the old code, pass on the new; `npm test` 119/119; gate exit 0; 0.4.3)
- [x] Task `timeout_ms` cannot be raised: the plugin contract caps task and subcommand timeouts at 600000 (`code-quality plugin-check` refused 1860000). A wiki that needs longer must not run inside the task
- [x] Provider decided by Greg, 2026-11-29: "use ai models plugin and metaharness do not create more debt" (decision `decisions-e85a41e9`)
- [x] Uncommitted 0.4.2 work finished: the direct `anthropic` API-key provider was removed as the debt Greg ruled out (patch kept outside the repo); the config-test isolation fix, SSSS 0.14.6 and total-recall-brain 3.52.3 kept
- [x] Each due wiki runs as a background Metaharness job (REFRESH-JOBS-01) (`meta-harness dispatch --background`) on the model from an ai-models `openwiki` profile, validated with `ai-models validate`; the nightly task only selects due repositories, dispatches and records job receipts; OpenWiki keeps no provider, key or model code (remove `resolveKey`, `token`, provider config)
- [x] 0.4.3 committed (`2ec9d82`) and installed on the Mac mini (`plugin install --replace`, sha256 eb5dff22…). Live `total-recall openwiki auto-refresh`: exit 1, "43 project(s) not started: one wiki may take 900s … this run has 540s" (2026-11-29). Its advice to raise the task timeout is wrong (capped at 600000); fix with the Metaharness change
- [ ] Not pushed yet: push with the Metaharness change as one batch
- [ ] Real refresh proven on the Mac mini
- [ ] Coverage: pages for source areas no page covers; first wiki for the 12 repositories without one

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
- [x] Greg chose (2026-11-14): one nightly refresh on a selected node, per REFRESH-COST-02

## REFRESH-COST-02 — Refresh on a schedule, from real changes, with a chosen model

- [x] OpenWiki README read; setup measured against it (audit, 2026-11-14)
- [x] Git plugin no longer requests a refresh after commits (tr-plugin-git-sentinel 2.3.0)
- [x] Default ignores in a managed `.openwikiignore` block, never hiding a cited path; staleness ignores the same paths
- [x] Commits that change only package.json version strings are not counted (`versionOnlyCommits`)
- [x] No hardcoded model; explicit error when none is configured; Mac mini configured with `deepseek/deepseek-v4.1-flash`
- [x] Default repository concurrency 2
- [x] Nightly schedule; `openwiki schedule` selects the Mac mini
- [x] portfolio-site session start ingests only
- [x] Full suites (111/111, git plugin 142/142); reinstalled (0.3.0, 2.3.0); verified live
- [x] Bundled copies in total-recall's scaffold pick these up at its next release (`scripts/sync-scaffold-plugins.mjs`): Total Recall 3.47.0 bundles 0.3.0, verified on the Mac mini, cloud and MacBook (2026-11-14)

## REFRESH-COST-03 — Wikis only for the operator's own repositories

- [x] Greg approved (2026-11-14): "YES OF COURSE WHY WOULD WE NEED THAT"
- [x] Config `exclude` list; survives `config set` and `config reset`
- [x] Refresh never creates a wiki or resumes an interrupted creation, `--force` included
- [x] Excluded projects reported, never refreshed; `propagate` skips them and unfinished wikis; `generate` refuses them
- [x] `openwiki exclude` command and manifest entry; 0.4.0
- [x] Tests 117/117
- [x] Mac mini: exclusions set, backups/probe/clones unregistered, hermes-agent and pi clones cleaned, report verified
- [ ] Bundled copies pick up 0.4.0 at the next Total Recall release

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
| 2026-11-14T10:20Z | Claude Code (Opus 5.5), Mac mini | REFRESH-COST-02 implemented (Greg: "Yes, fix the setup") | OpenWiki README read first. `DEFAULT_IGNORES` + `effectiveIgnores` (cited paths protected) + managed `.openwikiignore` block written before each generation; staleness excludes the same paths and subtracts commits whose only change is package.json version strings (checked against a week of tr-plugin-git-sentinel history: 3 pin commits classified version-only, 34 real changes kept). No model default (`NO_MODEL` before credentials or dispatch); Mac mini config `deepseek/deepseek-v4.1-flash` ($0.051/M in, $0.203/M out vs deepseek-chat $0.257/$1.029 on 2026-11-14). Repository concurrency 2. `auto-refresh` at `20 1-5 * * *`; new `openwiki schedule` placed it on macmini (`automations list --local`: selected). Git plugin 2.3.0 drops the post-commit request. Built on the uncommitted OPENWIKI_RELIABILITY_AND_PARITY work in this checkout. `npm test` 111/111 (disposable HOME); git plugin 142/142. Live: report 48 current, 1 due from real commits, 7 resuming incomplete runs, 1 uninitialized (hermes-agent), 4 held. The daemon caught up the missed 02:20 slot on placement: 2 repositories started, both refused 402, rest deferred. | `src/refresh.mjs`, `src/config.mjs`, `src/generate.mjs`, `cli.mjs`, `plugin.json`, tests; tr-plugin-git-sentinel `src/ops/commit-memory.mjs` |
| 2026-11-14T20:25Z | Claude Code (Opus 5.5), Mac mini | REFRESH-COST-03 implemented (Greg: "YES OF COURSE WHY WOULD WE NEED THAT") | Cause traced to a 2026-11-12 session that ran `brain register` on every unregistered folder under ~/github in answer to "UNREGISTERED REPOS HUH?". Config `exclude` list; `isDue` never makes an excluded project or one without a finished wiki due (`--force` included); `refresh` reports `excluded`/`no-wiki`; `propagate` and `generate` honour the list; `openwiki exclude` command; 0.4.0. `npm test` 117/117. Installed with `plugin install --replace` (v0.4.0, previous copy retained). Live: excluded 10 roots; unregistered hermes-agent, pi, ssss.pre-rewrite.bak, total-recall.pre-rewrite.bak, tr-plugin-test-scaffold-probe; restored AGENTS.md/.gitignore and removed `.agent/skills`, INSTRUCTIONS.md and openwiki/ from hermes-agent (its older `.agent/node_modules` kept) and pi (both `git status` clean). Report after: 71 registered, 11 due (all operator repositories), 0 without a finished wiki, 5 excluded. Rules saved: global invariants-f7294794, anti-patterns-1d7e2dbb. Model config unchanged (`deepseek/deepseek-v4.1-flash`). | `src/config.mjs`, `src/refresh.mjs`, `src/generate.mjs`, `src/upstream-watcher.mjs`, `cli.mjs`, `plugin.json`, tests |

| 2026-11-17 | Codex | Planned single-node watcher after checking cloud and Mac mini receipts. | Live watcher and Operator Alerts receipts |
| 2026-11-17 | Codex | 117 owner tests passed. Configured only the Mac mini to send release announcements across the three reachable node installs. The watcher verified prior delivery. Two bounded generation attempts stopped before a plan was submitted, so generator validation is still open. | Live CLI receipts and owner tests |

## REFRESH-JOBS-01 — Wikis are written by Metaharness jobs (2026-11-29)

- [x] Metaharness local background dispatch up to 90 minutes (tr-plugin-meta-harness, committed locally, installed)
- [x] ai-models profile `openwiki/wiki`: openai gpt-6.2-sol, fallback anthropic claude-sonnet-5-5, `--verify` live
- [x] `src/jobs.mjs` (runner from the profile, prompt, background dispatch, job state, collection with checks) and `test/jobs.test.mjs` on real disposable git repositories
- [x] refresh / auto-refresh / generate on jobs; `isDue` running state; auto-refresh task 300000 ms, `--budget-ms` removed
- [x] Removed: `vendor/` (17.6 MB generator bundle), `src/token.mjs`, `src/upstream-watcher.mjs`, `token`/`watch`/`propagate` commands and the `watch` task, `secrets`, provider/model/max_tokens config, three UI chunks; five chunks, the panel status, SKILL.md, README and the quick start reworded. The capability brick keeps its pure version helpers (public API)
- [x] `npm test` 94/94; installed on the Mac mini (sha256 c6ba3adb…); live config rewritten to `{timeout_ms: 1800000, exclude}`
- [x] `code-quality-check --tier remote` exit 0 for OpenWiki and Metaharness
- [x] One real wiki refreshed end to end on tr-plugin-domains. First job `mx28pt16-5a2549ca` (453 s, included usage) failed at its goal check: Codex refused a non-strict output schema (fixed in Metaharness 0.5.12, MH-CODEX-STRICT-SCHEMA); collection correctly recorded the failure and left the checkout untouched. Second job `mx2982gk-dde5d91d` (499 s, included usage) was accepted: 20 changed and 12 new pages, concrete and cited to source, committed on their own in tr-plugin-domains
- [x] Found by the proof: an update job that finds nothing to change counted as a failure (it would be redispatched nightly); it now makes the wiki current. Accepted pages are now committed (`commitWiki`, pathspec-only) instead of left dirty in 44 checkouts. A failed job's empty branch is deleted
- [ ] Push both plugins; propagate to the mesh

- `2026-11-29T20:15Z` | Claude Opus 5.5 (Claude Desktop, Mac mini) | REFRESH-JOBS-01: `src/jobs.mjs`, refresh/auto-refresh/generate on Metaharness jobs, provider/key/model code, bundled generator and upstream watcher removed (0.5.0). `npm test` 95/95, gate exit 0, installed. Live: profile `openwiki/wiki` (openai gpt-6.2-sol, fallback anthropic claude-sonnet-5-5); tr-plugin-domains refreshed end to end by job `mx2982gk-dde5d91d`. Metaharness 0.5.11 (background dispatch up to 90 min) and 0.5.12 (strict Codex output schema), 515/515, gate exit 0. |

## REFRESH-BREAKER-01 — 2026-11-30

- [x] Refused-at-launch jobs are collected as `not-started`, ignored by `lastAttemptStart`, and selected again in the same run
- [x] `breakerHeadroom` limits new jobs: none while the breaker is open, otherwise the hour's remaining budget at 3M per job; a budget deferral is not a failed run
- [x] `npm test` 101/101; gate exit 0; 0.5.1 carries Codex's 3M update-job cap
- [x] Installed on the Mini; the live run collected the refused tr-plugin-auth and tr-plugin-code-quality jobs as not started (both due again, not held) and started chronosphere and documenso within budget (breaker 4.5M of 15M). documenso is a fork of documenso/documenso: its job was cancelled and the repository excluded. Pushed (e6b8043); OpenWiki 0.5.1 on the cloud node and the MacBook; Metaharness 0.5.22 installed on the MacBook from the Mini peer (the GitHub install had timed out twice)

## REFRESH-REVIEW-01 — Bound refresh review to source evidence

- [x] Repair update prompts and the dispatch goal. Align the OpenWiki skill.
- [x] Verify recorded-range, missing-marker and init behavior in the jobs fixtures, including the 3M update cap.
- [x] Pass both configured Code Quality gates on the repair revision.
- [x] Verify plugin compliance and all 102 tests on the integrated source.
- [ ] Obtain operator release authority. Promote the gated revision to the linked Mac mini install and verify the next selected-node refresh and collected result.

## Action Log

| Timestamp (UTC) | Agent | Action | Result | Evidence |
| --- | --- | --- | --- | --- |
| 2026-12-02T09:27:53Z | Codex | Verify isolated base and record REFRESH-REVIEW-01 in all five project documents | Read-only receipt status confirms `mx5x3ewk-4167473d` failed the goal check and included unrelated pages in the requested review. Record bounded incremental review and comprehensive review when the generation commit is absent. | `d1fe7f2`; `total-recall meta-harness watch mx5x3ewk-4167473d --tail 8 --json`; audit and Git diff reference |
| 2026-12-02T09:27:53Z | Codex | Record the operator’s read-only comparison on the exact receipt ranges | Name-status versus full diff, in lines and bytes: gro-crm 39 / 1,326 versus 74,422 / 2,596,334; chronosphere 262 / 15,360 versus 71,374 / 2,907,565; festech.live 259 / 15,293 versus 92,262 / 5,606,453. | REFRESH-REVIEW-01 audit table and Automations record `plugin-tasks:5c49b6f3515142ff0b12` |
| 2026-12-02T09:30:33Z | Codex | Recover the routed source and complete the dispatch regression tests in the isolated owner worktree | Included-plan job `mx5x8sqp-e136eb38` reached its token limit and saved the source, skill and project edits in `9f28abd`. The alert responder required actual page corrections in the goal and added tests for the pinned range, legacy update and init. The 02:20 slot remains the latest recorded failure. Both jobs it launched have since failed their goal checks. | `node --test test/jobs.test.mjs` on the Mac mini, 20 passed, exit 0. `total-recall git diff --check` passed. |
| 2026-12-02T09:31:28Z | Codex | Independently verify the committed repair on the Mac mini | Plugin compliance and all 102 package tests passed on clean revision `8d3b2ec43e6ed675e63fb442571a7fd704ed16ef`. Full gate exit 0, two gates ran and none were skipped. Release remains pending operator authorization. The live checkout retains its pre-existing package pin edits. | Code Quality run `a865e0f3-ad31-4438-870c-f2667b89e823` and the underlying test log. |
- `2026-12-03T07:32:38Z` | Codex, Mac mini | REFRESH-JOBS-01 skill review for the owner's December 3 decision. Traced `refreshCommand`, `autoRefreshCommand` and `generateWiki` to `startJob`, reviewed `resolveRunner`, `collectJob` and `loadOpenWikiConfig`, and confirmed that the shipped skill has no bundled references. The checkout already routes wiki model work through Metaharness. Rewrite the existing skill text, align release metadata at 0.5.2, and run `npm test` in this checkout for the harness handoff.
- `2026-12-03T07:34:05Z` | Codex, Mac mini | Rewrote the shipped skill in place and verified version 0.5.2 in the skill, plugin manifest, npm manifest and both root lockfile entries. `npm test` passed 101/101 with exit 0. Checkout CLI `status --json` reported background Metaharness jobs and the `openwiki/wiki` profile, and `refresh --help` showed the current flags. The change is ready for the harness to commit.
| 2026-12-03T08:27:36Z | Codex, Mac mini | Verify the new failure receipts and integrate the existing repair with `main` in its original isolated worktree | The latest scheduled run rejected both collected results for incomplete source verification. Read-only Git comparisons on the exact receipt ranges reproduced the oversized review input. Preserved the current 0.5.2 skill when resolving the merge. The linked install still uses `2b6fd86`. | [Audit](OPENWIKI_UPSTREAM_WATCHER_AUDIT.md); Automations `plugin-tasks:5c49b6f3515142ff0b12`; Metaharness `mx7ae8po-6350a322` |
| 2026-12-03T08:29:09Z | Codex, Mac mini | Run the owner's full Code Quality gate on the clean integrated source | Plugin compliance and 102 tests passed. Both configured gates ran and exited 0. The existing update cap, admission, and goal checks remain in force. Push and activation of an exact gated revision in the linked Mac mini checkout require operator authority. After activation, verify a scheduled run that starts a job and a later receipt that accepts its result. | `52132209c4c99aa299e49261a37f41c90ef0c885`; Code Quality run `cf863d9d-9a55-44af-88ef-54ba72bf288b` |
