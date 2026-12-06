# OpenWiki Reliability, Quality & Parity — Product Requirements Document (PRD)

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`  
**Owner**: `tr-plugin-openwiki`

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

## 2026-12-06 update batching requirements

- **REQ-6 (Scoped, Restartable Updates)**: Starting from the last accepted OpenWiki source revision, identify changed source paths and existing Markdown pages that cite those paths. Route affected pages in restartable batches. Persist the plan and progress so a failed or interrupted batch can be retried without losing accepted pages or advancing the accepted source revision. If impact evidence is unavailable, use an explicit all-page fallback plan, still divided into batches.
- **REQ-7 (Fleet Budget Preservation)**: Every update batch must continue to request `UPDATE_JOB_MAX_TOKENS` (3,000,000); breaker headroom must count each admitted batch against that amount. Do not dispatch a batch when fleet admission has no room.
- **REQ-8 (Acceptance Semantics)**: Only after every batch for a target source revision is accepted may OpenWiki mark that revision current. A failed or refused batch must preserve the last accepted revision and accepted pages.
