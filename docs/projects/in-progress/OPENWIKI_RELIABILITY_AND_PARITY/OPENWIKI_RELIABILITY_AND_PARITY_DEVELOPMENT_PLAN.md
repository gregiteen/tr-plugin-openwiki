# OpenWiki Reliability, Quality & Parity — Development Plan

## ORP-10 — Delivery sequence

1. Reconcile the cancelled queue receipts and any OpenWiki markers. Measure plan and scan cost on unchanged, ignored, small-diff and backlog repositories. Compare against the ORP-10 audit and ORP-08 baseline.
2. Ship scoped diff planning, page-map and checkpoint behavior with acceptance checks for two commits in a window, shared dependencies, rename/delete, missing markers, partial failures and concurrent collection. Verify zero calls on unchanged inputs and byte-identical unaffected pages.
3. Configure one cloud-daemon schedule with bounded admission and measured per-batch caps. Model calls use the least expensive eligible approved route with a strict token bound. Clear admission holds only when their underlying evidence changes.
4. Re-run the same benchmark on the candidate; verify one genuine accepted refresh, one no-op, restart/resume, live schedule and evidence retrieval. Run owner gates and independent review on the exact revision. Publish the plugin and update bundle pins where applicable, verify propagation and node receipts, then clean up only landed job branches and worktrees. Record every stage in the tracker.

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`

## ORP-09 — December 5 nightly refresh admission and placement

1. Confirm current selected-node placement and read existing jobs before opening new ones. Reconcile the ORP-08 time budget against the measured due scan and remaining scheduled window.
2. Persist eligible deferrals and honor Metaharness admission without duplicate wiki jobs or repeated checks against a busy gate.
3. Verify a scheduled refresh on the designated node produces one fresh wiki revision and reports remaining due work accurately.

## Phases
1. **Phase 1 — Generation, Redaction & Propagation Guard**:
   - Export `redactSecret` and `CREDIT_REFUSAL` (or shared helper) and update `src/generate.mjs`, `cli.mjs`, and `src/upstream-watcher.mjs`.
2. **Phase 2 — Discovery, Search, Graph & Lint Accuracy**:
   - Update `src/mesh-vaults.mjs` (`discoverAllHubs` `nested` propagation).
   - Add shared code-block-safe Markdown link extraction and same-repo priority resolution for `src/graph.mjs` and `src/lint.mjs`.
   - Enable `nested: true` by default in `searchWikiHubs`, `buildKnowledgeGraph`, and `lintWikiHubs`, and add remote `--node` delegation to `lintWikiHubs`.
3. **Phase 3 — Native UI Panel (`ui/panel.js`)**:
   - Add link health (`lint`) action + issue summary and orphan listing to `ui/panel.js`.
4. **Phase 4 — Tests & Verification**:
   - Add targeted unit tests covering all new behaviors and regressions; run full `npm test` and CLI smoke checks.

Verify the update request includes the token bound. Verify the existing owner collects failures and keeps the last accepted wiki. Monitor the live retry and report collection separately.

## 2026-12-05 Addendum: ORP-08 execution plan

1. Record audit, PRD, architecture, tracker (done in this pass, before source change).
2. Change `gitRun` in `src/refresh.mjs` to call `git` directly. Keep the injectable `git` parameters.
3. Add a regression test in `test/refresh.test.mjs` asserting that `isDue`/`staleness` route read probes through `git`, not `total-recall`.
4. Time `isDue` on the same two repositories again. Expect well under 1 s each.
5. Run the full suite (`npm test`) on the Mac mini in the background, read the real exit status.
6. Run `openwiki refresh --json` (report-only) on the Mac mini and confirm it finishes under 300 s with no job dispatched.
7. Commit and push are out of scope for this run (publication authority unavailable). Record the exact remaining release step in the tracker.
