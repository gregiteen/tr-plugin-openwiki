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
