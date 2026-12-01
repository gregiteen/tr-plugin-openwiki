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
