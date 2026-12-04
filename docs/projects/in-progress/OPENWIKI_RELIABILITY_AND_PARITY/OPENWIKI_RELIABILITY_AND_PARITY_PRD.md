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

The live preservation check requires the active wiki pages and their acceptance marker to survive failed updates. A later bounded Total Recall update must have its own accepted collection receipt and a current freshness report.

The verification suite checks remote forwarding through the shell boundary, including lint. Its fixture should stay within the existing watchdog on the sanctioned node.

If the OpenWiki acceptance commit fails, the active pages and last accepted markers must retain their previous bytes. Record the failed collection and retain the job candidate. Preserve unrelated staged changes.
