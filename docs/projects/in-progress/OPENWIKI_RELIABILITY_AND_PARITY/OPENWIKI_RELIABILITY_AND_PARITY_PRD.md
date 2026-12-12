# OpenWiki Reliability, Quality & Parity — Product Requirements Document (PRD)

## ORP-10 — Change-driven refresh and evidence

- One scheduled cloud-daemon owner, with a short change coalescing window starting at 30 minutes and a daily reconciliation. Verify placement and cadence against actual schedule receipts and the active branch mix.
- A renderable source diff produces a bounded set of affected pages before any model call. No-op, unchanged or ignored inputs consume zero model tokens. Preserve unaffected pages byte for byte. Handle renames, deletes, shared dependencies, incomplete legacy markers and genuine new areas.
- Keep at most one active refresh and one coalesced latest target per repository across retries. Preserve accepted pages on failure. Reconcile cancelled jobs and use eligibility-change evidence, reset times and backoff to prevent retry churn. Explicit initial generation keeps its own entry point and visibility.
- Record page counts, input revision, checkpoint, time, usage, model and admission evidence. Use deterministic analysis first and the least expensive eligible model where prose judgment is necessary. Reuse the native evidence provider and return source path, immutable revision/hash, citation range and freshness for scoped passages.

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`  
**Owner**: `tr-plugin-openwiki`

## ORP-09 — December 5 nightly refresh admission and placement

A selected runner collects existing refresh results and advances due repositories within its available budget. Placement, deferred work, admission pressure and actual wiki updates remain visible in receipts.

## 1. Goals
1. Bring `generate` into full parity with `refresh` for headless execution, model/provider routing, token bounds, timeout enforcement, and credential redaction.
2. Make `search`, `graph`, and `lint` accurate across nested `openwiki/` subdirectories, multi-vault scopes, and remote mesh nodes without code-block false positives or cross-repo filename collisions.
3. Surface documentation link health (`lint`) and orphan visibility in the native `openwiki-panel` UI (`ui/panel.js`).
4. Protect `propagateUpdates` against repeated provider credit refusals (`402`).

## 2. Requirements
- **REQ-1 (Generate Parity & Redaction)**: `generateWiki` must pass `-p`, `--modelId`, provider env vars, max-token bounds, enforce `config.timeout_ms`, and redact credentials from all error messages. `generateCommand` must format `--dry-run` cleanly in text mode.
- **REQ-2 (Nested Discovery Consistency)**: `discoverAllHubs` must honor `nested` across both workspace and `--all-vaults` scans. `searchWikiHubs`, `buildKnowledgeGraph`, and `lintWikiHubs` must scan nested pages by default.
- **REQ-3 (Lint & Graph Accuracy)**: Strip fenced code blocks and inline code before extracting Markdown links and wikilinks. Prefer same-repository targets over global basename fallbacks. Support remote `--node` execution in `lintWikiHubs` via `execOnMeshNode`.
- **REQ-4 (Native UI Lint & Orphan Visibility)**: Add a "Check health" (`lint`) section/action in `ui/panel.js` respecting the workspace/all-vaults scope selector, and display orphan details in the topology view.
- **REQ-5 (Propagation Credit Guard)**: `propagateUpdates` must stop processing remaining repositories if a provider returns a credit refusal (`402`).

Bound incremental OpenWiki refresh jobs in Metaharness and keep failed outputs on record through the existing owner workflow.

## 2026-12-05 Addendum: nightly refresh must finish inside its task timeout (ORP-08)

- Requirement: the nightly `openwiki auto-refresh` must complete its due check for every registered repository inside the declared 300 s task timeout, so it can start the due jobs.
- Requirement: read-only git probes must not start the Total Recall CLI. Writes keep going through `total-recall git`.
- Non-goal: changing which repositories are due, the retry interval, the token budget, or the Metaharness routing.
- Non-goal: changing the task timeout. The fix is at the source of the slowdown.
