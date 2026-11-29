# OpenWiki Radical Utility: Next-Gen CLI & UI Card — Development Plan

> **Project Prefix**: `OPENWIKI_RADICAL_UTILITY`  
> **Kanban State**: In Progress  
> **Date Started**: 2026-11-04  
> **Author**: Antigravity  
> **Based on Architecture**: `OPENWIKI_RADICAL_UTILITY_ARCHITECTURE.md`  

---

## Capability verification before card acceptance

1. Close the disposable-home suite failure (OW-A1) and prove installed `hubs`, `context`, `search`, `graph`, `lint`, `bootstrap --dry-run` and explicit ingest/readback. Exercise inaccessible and stale wiki state.
2. Verify real mesh scope with no silent fallback. Complete the three outstanding CLI actions or narrow the advertised contract explicitly through this plan.
3. Use the existing fork/bundle and upstream watcher projects for headless generation and selected-node proof. Accept the card after its actual CLI workflows pass; retain the separate reduced brick proof.

Close OW-A4 before accepting provider-backed controls: remove positional credential setup, verify candidate values and Auth readback through the same operation, and add rejection/redaction checks.

## 1. Phases & Milestones

FLEET-01: replace the ambient discovery assertion with present/absent HOME-and-registry fixtures; run focused tests then the full scoped `npm test` in an isolated environment on the Mini. Record actual counts/exits and shared Auth/installed-host blockers. Preserve card and unrelated changes.

### Phase 1: Core CLI Modules Implementation
- **Task 1.1**: Author `src/search.mjs` for keyword and fuzzy evidence passage searching.
- **Task 1.2**: Author `src/graph.mjs` for markdown link topology extraction and Mermaid/JSON export.
- **Task 1.3**: Author `src/token.mjs` for Total Recall secrets store integration.
- **Task 1.4**: Author `src/lint.mjs` for link integrity and documentation hygiene checks.
- **Task 1.5**: Author `src/generate.mjs` for targeted repository/topic wiki generation.
- **Task 1.6**: Update `cli.mjs` to register `search`, `graph`, `token`, `lint`, and `generate` subcommands.
- **Task 1.7**: Update `plugin.json` manifest with new command definitions and arguments.

### Phase 2: Comprehensive Unit Testing
- **Task 2.1**: Author `test/search.test.mjs` verifying keyword matching, excerpting, and JSON output.
- **Task 2.2**: Author `test/graph.test.mjs` verifying node extraction, edge linking, and Mermaid formatting.
- **Task 2.3**: Author `test/token.test.mjs` verifying secrets status check and mock/live secret resolution.
- **Task 2.4**: Author `test/lint.test.mjs` verifying link validation and broken link detection.
- **Task 2.5**: Author `test/generate.test.mjs` verifying target generation dispatcher arguments.
- **Task 2.6**: Execute `npm test` across `tr-plugin-openwiki` and achieve 100% test pass rate.

### Phase 3: Bespoke UI Card Authoring (`ui/card.js`)
- **Task 3.1**: Re-architect `ui/card.js` with 6 interactive screens:
  - Screen 1: `hubs` (Hubs Explorer & Live Reader)
  - Screen 2: `search` (Evidence Search & Q&A)
  - Screen 3: `graph` (Interactive Topology SVG Visualizer)
  - Screen 4: `generate` (Targeted Generator & Fleet Refresh)
  - Screen 5: `config` (Engine Settings & Token Vault)
  - Screen 6: `lint` (Wiki Hygiene & Link Health Inspector)
- **Task 3.2**: Author full styled Markdown reader component inside card shadow DOM.
- **Task 3.3**: Author interactive SVG node-link graph with hover tooltips and click navigation.
- **Task 3.4**: Author secure API key entry panel writing directly to Total Recall auth vault.
- **Task 3.5**: Update `test/card-logic.test.mjs` and add `test/card-radical.test.mjs` verifying DOM structures, zero mock arrays, and touch targets.

### Phase 4: Core Scaffold, Brain Sync & Full Verification
- **Task 4.1**: Sync all updated plugin files to `scaffold/.agent/skills/total-recall/plugins/openwiki/`.
- **Task 4.2**: Sync all updated plugin files to `~/.agent/skills/total-recall/plugins/openwiki/`.
- **Task 4.3**: Run `node scripts/sync-scaffold-plugins.mjs` and verify zero drift in `scripts/scaffold-plugins.json`.
- **Task 4.4**: Verify CLI subcommands through `total-recall openwiki <cmd>`.
- **Task 4.5**: Update Project Tracker with full evidence.

## TASK-CONTEXT-01 — task evidence provider

1. Complete the source audit and record Mini baselines before implementation (A-001–A-003, TC-R1–TC-R4).
2. Author the bounded read-only provider in this owner repository; expose its module and CLI operation without copying domain code into core.
3. Verify passage selection, explicit relevant links, path containment, source hashes and freshness/fallback diagnostics using isolated temporary workspaces.
4. Run focused provider tests in background on the Mini, then the owner suite; record actual exits and live selected-workspace evidence. Root verifies core composition and scaffold parity separately.
5. Repair A-004 command declarations against the actual parsers and add executable-router/manifest parity coverage (TC-R5).
6. Address A-005 with interrupted generation reporting and seed-line relevance. Verify the actual command route and linked source through owner tests (TC-R6).
7. Address A-006 with nested task discovery and body-only passage selection. Verify nested page and current source retrieval against the live workspace (TC-R7).

8. Add the explicit registered scope to native search and topology and validate both returned scopes using installed owner actions.

## OW-A5 Verification sequence

1. Verify the noon scheduler receipt, the current checkpoint, the official native runner contract and the isolated owner baseline.
2. Reproduce stderr and signal cases using disposable child processes. Fix the asynchronous report and prioritize failed rows in the human report. Run the owner suite and exercise the candidate's targeted read-only command.
3. Keep a single-repository generation and final page verification open until a metered run is authorized.

## DOCS-QS-01 — Quick-start verification plan

1. Read the manifest, command help, and owner implementation.
2. Run the selected local CLI or isolated fixture and record its output and exit status.
3. Link the quick start and one shared capture, then verify all added relative links and whitespace. The [Quick start and screenshot](../../../QUICKSTART.md#local-verification) carries the outcome.
