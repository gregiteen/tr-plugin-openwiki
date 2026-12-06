# OpenWiki Reliability, Quality & Parity — Architecture

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`

## 1. Shared Helpers & Module Boundaries
- **Markdown Link Extraction (`src/markdown-links.mjs` or shared helper)**:
  - Strip fenced code blocks (```` ```...``` ```` and `~~~...~~~`) and inline code spans (`` `...` ``) before running link extraction so `src/graph.mjs` and `src/lint.mjs` share identical, false-positive-free parsing.
  - Resolve targets in order: (1) exact relative path from the source file's directory, (2) same-repository `fileName` / `title` match, (3) cross-repo fallback only when unambiguous.
- **Credential Redaction & Generator Env**:
  - Export `redactSecret(value, key)` from `src/refresh.mjs` (or shared utility) and reuse it in `src/generate.mjs` so no API key ever leaks into CLI/JSON errors.
  - Align `generate.mjs` child process args and env with `refresh.mjs` (`-p`, `--modelId`, `OPENWIKI_PROVIDER`, `OPENWIKI_OPENROUTER_MAX_TOKENS`, `OPENWIKI_MAX_OUTPUT_TOKENS`, timeout).
- **Mesh Delegation**:
  - `lintWikiHubs` delegates to `execOnMeshNode(node, ['lint', ...(allVaults ? ['--all-vaults'] : []), '--json'])` when `node` is a non-local mesh peer, matching `searchWikiHubs` and `buildKnowledgeGraph`.
- **Native UI (`ui/panel.js`)**:
  - Uses existing `this.host.run('lint', ...)` operation and existing SSSS design tokens (`--color-*`, `--typography-*`, `--spacing-*`) without adding external dependencies.

Give each update job at most 3 million tokens through the existing Metaharness `maxTokens` request. Two default concurrent updates then account for at most 6 million measured tokens before interruption. Explicit initial wiki generation keeps its existing behavior.

## 2026-12-06 update batching design

- Treat `.generation.json` as the last fully accepted source revision. Compute changed source paths from that revision to captured target HEAD through the owning Git adapter.
- Map changed paths to existing pages using repository-relative source references in the Markdown. Use deterministic page ordering. If no trustworthy mapping exists, explicitly plan all existing pages instead of dropping coverage.
- Persist a versioned update plan in an OpenWiki marker containing immutable source base and target, ordered batches, completed batch IDs, and current batch. Dispatch one batch at a time with the unchanged `UPDATE_JOB_MAX_TOKENS` request. A retry reuses the pending batch; completed batches are not repeated.
- Keep the accepted-generation marker unchanged while batches remain. Update it to the captured target only when all planned batches pass `collectJob`; preserve batch state on failure and clear it only after final acceptance.
- Keep `breakerHeadroom` based on the unchanged per-job cap so each additional batch remains a separate fleet-admission unit. Initial generation keeps its existing behavior.
- If HEAD moves during an in-progress plan, finish or explicitly abandon that immutable target plan before planning a newer target; never relabel partial work as current.
- Existing page `repo://` evidence is the source-to-page mapping. Each batch contains at most four pages and lists only changed source paths cited by those pages; when mapping has no matches, all pages are batched explicitly.
