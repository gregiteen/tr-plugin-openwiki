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

Set a 3 million token interruption threshold on each update through the Metaharness `maxTokens` request. Two concurrent updates require 6 million tokens of admission headroom. Explicit initial wiki generation keeps its existing behavior.

The shared link index records when a global key matches more than one distinct hub. After exact and same-repository resolution, an ambiguous global key leaves the link unresolved for both lint and graph. The refresh verification distinguishes the Metaharness terminal result, the OpenWiki collection receipt, the active page bytes, and the generation marker.

Metaharness checks the request cap against observed usage events. Cancellation may follow an event that already exceeds 3 million tokens, as the bounded Total Recall receipt demonstrates.

OpenWiki acceptance owns publication of wiki candidates. The Metaharness integration must keep job writes isolated from live pages, hand the candidate back for validation, and let OpenWiki advance the acceptance marker after publication succeeds. The current routed closeout order fails this requirement.

The Mesh forwarding test fixture returns status, executes the received command, and records the forwarded arguments directly from a shell. The test uses NUL delimiters to preserve each argument exactly.

Before applying a validated candidate, retain the existing bytes and Git index entries for affected wiki paths and owner markers. If the local acceptance commit fails, restore those paths and write a failure receipt. Retire the candidate branch only after the acceptance commit succeeds.
