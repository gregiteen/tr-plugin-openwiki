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

Recheck Phase 2 against the current checkout. Preserve exact and same-repository link precedence, reject ambiguous global fallback, and verify the shared lookup through graph and lint. Recheck Phase 4 against the installed owner and configured Mac mini gates. The live preservation and accepted-refresh checks remain subject to the release and operator gates in the [upstream watcher tracker](../OPENWIKI_UPSTREAM_WATCHER/OPENWIKI_UPSTREAM_WATCHER_PROJECT_TRACKER.md).

Before approval for another live proof, resolve the Metaharness candidate handoff with its owner. Exercise the accepted and failed paths on a repository with a Git-ignored wiki, including publish failure and a byte-for-byte readback of the active pages. Keep the `REFRESH-REVIEW-01` release gate in force.

Remove redundant runtimes from the Mesh forwarding fixture, preserve the watchdog and literal shell assertions, and include remote lint in the same test. Rerun the configured full gate.

Reproduce the local publication failure with a disposable Git checkout and a rejecting commit hook. Restore the selected wiki paths and staged entries on failure, retain the candidate, and record the failed collection. Verify that the existing successful collection still commits only its pages and markers. Rerun the full Mac mini gates. Live proof remains subject to the separate Metaharness handoff and release gates.

The Metaharness handoff must retain the no-publication setting in the background request and in quota replay. Verify both paths before wiring OpenWiki to the new CLI option. The ignored-wiki acceptance path also needs an owner-approved way to apply candidates that respects the repository's Git ignore policy.
