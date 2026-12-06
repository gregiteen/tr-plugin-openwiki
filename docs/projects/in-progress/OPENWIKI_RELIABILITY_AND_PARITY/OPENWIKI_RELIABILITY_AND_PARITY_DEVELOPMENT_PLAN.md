# OpenWiki Reliability, Quality & Parity — Development Plan

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`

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

## 2026-12-06 scoped batch work

1. Add deterministic source-change to page-impact selection from the last accepted revision and target HEAD, with tested all-page fallback behavior.
2. Persist immutable batch plans and restart progress in OpenWiki markers; dispatch one batch per update while preserving the 3,000,000-token request and breaker accounting.
3. Update collection so accepted pages persist per batch, failures retain the plan and accepted source revision, and the marker advances only after all batches complete.
4. Add focused tests for impact selection, multi-batch planning, restart after failure, unchanged fleet budget enforcement, and a previously failing fixture reaching accepted/current status without a provider call.
5. Run the focused suite and inspect the command's actual exit status. Do not start a live Metaharness job in this assignment, per the operator's explicit instruction.

### Verification status — 2026-12-06

- Steps 1–4 implemented and verified in `test/jobs.test.mjs` (21 passed, 0 failed), including token-limit split/restart and final accepted-marker advancement.
- Step 5 focused suite completed. Live provider acceptance is not verified because the operator explicitly prohibited Metaharness job submission; the existing capacity-held follow-up remains untouched.
