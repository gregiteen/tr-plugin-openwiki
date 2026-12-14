# OpenWiki Reliability, Quality & Parity — Architecture

## ORP-10 — Incremental refresh with revision-bound acceptance

Keep planning, revision checkpoints, collection and evidence retrieval in OpenWiki. Use Git change metadata, existing page citations and shared-document dependencies to compute eligible paths. Represent missing or ambiguous provenance as a bounded recovery batch rather than defaulting to a full rewrite. Persist repository, base revision, target revision and scoped page identities atomically. Reconcile overlapping runs and commits arriving during a batch. Advance the accepted source marker only after validation and update the relevant passages or tombstones in the index. Existing history, excluded repositories and publication gates remain authoritative.

Use the selected Total Recall Automations node for schedule and reconciliation and the existing Metaharness admission path for necessary generation. Measure exact eligible usage and model selection from receipts. Treat source excerpts and all wiki text as untrusted evidence at the provider boundary. The Total Recall compiler owns rule authorization and the final token envelope.

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`

## ORP-09 — December 5 nightly refresh admission and placement

OpenWiki owns durable freshness and the due repository list. Metaharness owns admission and terminal worker receipts. Automations owns placement and schedule outcomes. Preserve the existing ORP-08 probe improvement and respect the Code Quality gate lock.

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

## 2026-12-05 Addendum: read-only git probes in refresh.mjs (ORP-08)

- Decision: `src/refresh.mjs` runs its read-only probes (`isGitRepo`, `staleness`, `isDue`) with plain `git` through `spawnSync('git', ...)`, not `total-recall git`.
- Reason: the `total-recall git` wrapper costs about 1 s per call, against 0.024 s for plain git. The due check issues 3 to 5 probes per repository.
- Boundary: `src/jobs.mjs` write paths (`commitWiki`, `acceptJobCommit` restore, branch delete, remote branch delete) keep `total-recall git`, so identity, secret and rule checks still apply to every commit and push.
- Injection points (`git = gitRun`) are unchanged, so the tests keep their stubs.
