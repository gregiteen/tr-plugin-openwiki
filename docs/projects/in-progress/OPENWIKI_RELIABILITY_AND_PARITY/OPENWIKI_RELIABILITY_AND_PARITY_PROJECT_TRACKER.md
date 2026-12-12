# OpenWiki Reliability, Quality & Parity — Project Tracker

## ORP-10 — Incremental refresh and evidence

- [x] Verify the live schedule and cancel the 11 superseded OpenWiki refreshes. Pause the old schedule while the replacement is prepared.
- [ ] Record baseline planner work, tokens, job attempts, affected pages and freshness with source revisions.
- [ ] Implement and verify change detection, one coalesced target, scoped pages, resumable checkpoints, zero-model no-ops and index invalidation.
- [ ] Verify the conservative model and budget policy in one real bounded refresh and prove single cloud scheduler placement with a genuine reconciliation receipt.
- [ ] Pass owner gates and review, land, publish, propagate and verify the release. Remove only landed, job-owned temporary branches and worktrees after inspecting status.

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`  
**Status**: `in progress`

## ORP-09 — December 5 nightly refresh admission and placement

- [ ] **ORP-09.** Reconcile placement and ORP-08 budget, resume due refreshes under normal admission, and verify one real wiki update with accurate deferral counts.

| ID | Task | Status | Notes |
| --- | --- | --- | --- |
| ORP-01 | Evidence-based audit & 5-file Kanban docs | `done` | Completed 2026-11-13 |
| ORP-02 | `generate.mjs` & `cli.mjs` parity, timeout, redaction, dry-run output | `done` | Shared `buildGeneratorInvocation` & `redact` |
| ORP-03 | `upstream-watcher.mjs` 402 credit-refusal stop guard | `done` | Defers remaining repos on 402 |
| ORP-04 | `mesh-vaults.mjs` & `search.mjs` nested discovery consistency | `done` | `nested: true` default and `--all-vaults` propagation |
| ORP-05 | `graph.mjs` & `lint.mjs` code-block stripping, same-repo resolution, remote `--node` lint | `done` | Shared `src/markdown-links.mjs` |
| ORP-06 | `ui/panel.js` link health (`lint`) & orphan visibility | `done` | Added `#lint` health audit & orphan list |
| ORP-07 | Unit tests & full verification (`npm test`) | `done` | 100/100 tests passing |

## Action Log
- **2026-11-13T23:34-07:00** | Agent | Created audit, PRD, architecture, development plan, and tracker. Baseline `npm test`: 95/95 passing.
- **2026-11-13T23:36-07:00** | Agent | Implemented ORP-02..ORP-07 across `src/refresh.mjs`, `src/generate.mjs`, `src/upstream-watcher.mjs`, `src/mesh-vaults.mjs`, `src/search.mjs`, `src/markdown-links.mjs`, `src/graph.mjs`, `src/lint.mjs`, `ui/panel.js`, and `cli.mjs`. Verified `npm test` (100/100 pass) and CLI smoke checks (`lint --json`, `generate --dry-run`).

### 2026-11-30 refresh token limit

- [x] Verify the current incremental job lacked a per-job token limit.
- [ ] Verify the request budget in the owner suite and installation.
- [ ] Verify live collection for the Total Recall wiki retry.

- [x] Verified the incremental update request includes a 3 million token budget and installed the tested owner on the Mini.
- [x] Collected the live retry's cancelled result after it consumed about 3.13 million tokens. The job produced no accepted refresh.
- [ ] Verify a later bounded incremental run is accepted and the wiki is current.

- `2026-11-30T18:42:46Z` | Codex | Full owner gate passed. The Mini stores the capped update code and the cancelled job's failure receipt. The last accepted wiki remains active.

- 2026-12-01T21:02:11Z — Codex verified the owner dependency update to SSSS 0.14.8. The configured gate commands passed on the Mac mini. Project scaffold repair separately reported a current 0.14.8 receipt.

| ORP-08 | Nightly `openwiki auto-refresh` exceeds 300 s task timeout: read-only probes spawn `total-recall git` (~1 s per call) | `in-progress` | Addendum in AUDIT/PRD/ARCHITECTURE/DEVELOPMENT_PLAN. Fix in `src/refresh.mjs`. |

- 2026-12-05T01:00Z | Agent (Claude, Haiku 5.5) | Investigated delivered alert `plugin-task-macmini-mesh-ultrachat-app-openwiki-auto-refresh-2026-12-04T02-20`. Owner confirmed as `tr-plugin-openwiki` (linked from `~/.agent/skills/total-recall/plugins/openwiki`, clean on `main`). Root cause: `refresh.mjs` routes read-only git probes through `total-recall git`; `isDue` takes 3.1 to 5.3 s per repository; a report-only run exceeded 120 s. Audit, PRD, architecture and plan addenda recorded. Source change pending.
- 2026-12-05T01:0xZ | Agent (Claude, Haiku 5.5) | ORP-08 source change in `src/refresh.mjs`: `gitRun` now runs plain `git` for read-only probes; writes in `src/jobs.mjs` keep `total-recall git`. Added `test/read-probes.test.mjs` (fake `total-recall` on PATH that fails loudly; staleness must still measure a real repository). Verification on the Mac mini: `npm test` 103/103 pass, 0 fail; `isDue` per repository 3.1 s to 0.86 s (tr-plugin-openwiki) and 5.3 s to 1.6 s (portfolio-site); read-only `openwiki refresh --json` now 11 s with `ok:true` and the same counts (80 registered, 48 due, 0 dispatched), against more than 120 s before. Not exercised: `--apply` dispatch path (would start Metaharness jobs and spend tokens, so not run from this fallback). Working tree is uncommitted on `main`. Remaining release steps: commit (`total-recall git commit`), push to origin/main, and bump the plugin version, which needs publication authority that this run does not hold. The live linked runtime already uses the working tree.
- 2026-12-06T02:07:48Z — Codex updated the five project documents. Added ORP-09 using the December 5 Mini receipt and the cloud placement read. The plan retains ORP-08 and treats Metaharness admission as a dependency.

## Action Log

- 2026-12-08T20:01:57Z — Codex. Cancelled the 11 queued OpenWiki refreshes through Metaharness and verified five unrelated jobs remain. Paused the prior Mac mini schedule (`20 1-5 * * *`) through OpenWiki and verified that it is unplaced. Captured the report-only 82-record inventory and revised all five owner docs under ORP-10. No replacement job has started at this point.

- 2026-12-08T20:15Z — Codex verified cancellation of two replacement OpenWiki consolidation attempts (`mxf4qim0-d14513c8` and `mxf4tunf-17c572a0`) and submitted ORP-10 via Project Manager as `mxf4vxqv-986c9aed`. Raised the waiting parent to mission priority. The first worker consumed zero input and output tokens. DSH failed to import a native gate from a removed worktree; the supported installer reports a missing bridge. The parent remains quota-held and the old schedule is still paused. The owner worktree inventory shows no linked checkout for this job.
