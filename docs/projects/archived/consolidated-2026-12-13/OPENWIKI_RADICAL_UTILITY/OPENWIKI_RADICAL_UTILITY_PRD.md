# OpenWiki Radical Utility: Next-Gen CLI & UI Card — PRD

> **Project Prefix**: `OPENWIKI_RADICAL_UTILITY`  
> **Kanban State**: In Progress  
> **Date Started**: 2026-11-04  
> **Author**: Antigravity  
> **Based on Audit**: `OPENWIKI_RADICAL_UTILITY_AUDIT.md`  

---

## Capability and CLI acceptance

For the default plugin gate, a clean installed CLI must show what can actually be read from the chosen workspace and what is missing, stale or unavailable. Prove local bootstrap, evidence retrieval, lint and explicit ingest/readback separately from generator, mesh and schedules. Keep the proposed question query, lint fix and focused generation marked pending until exposed and verified. Card acceptance uses the same owner results; a rendered screen or responsive upstream endpoint cannot establish a generated or indexed wiki.

Provider credential acceptance (OW-A4) requires Auth-owned status, verified stdin-only setup, and truthful missing/invalid results. Command-line arguments and logs must never carry credential values.

## 1. Problem Statement

FLEET-01 requires the package suite to pass without an operator HOME. Vault-discovery acceptance must create its own global vault and project registry and also prove an absent vault. Keep all broader OW-A1–OW-A4 and card acceptance obligations open unless separately verified.

OpenWiki is the central knowledge graph and documentation wiki engine for Total Recall. While the engine has been bundled into a self-contained zero-dependency ESM binary, its daily operator utility is constrained:
1. Operators cannot query or search across generated wikis from the terminal or UI.
2. Generating a wiki for a specific repository requires verbose flags on `refresh` rather than an intuitive `generate` command.
3. The UI card is an executive action deck that cannot view markdown content, visualize knowledge graphs, or manage authentication keys.
4. Total Recall mandates that every plugin requiring an API key provide direct token commands and UI input for zero-friction setup (`[invariants-473efe83]`).

---

## 2. Product Objectives & Key Results (OKRs)

- **Objective 1 (Radically Useful CLI)**: Equip `total-recall openwiki` with comprehensive knowledge retrieval, targeted generation, topology extraction, token management, and linting.
  - *KR 1.1*: Add `openwiki search <query>` and `openwiki query <question>` with snippet extraction and cross-reference traversal.
  - *KR 1.2*: Add `openwiki generate [--repo <name>] [--path <dir>] [--output <dir>] [--focus <arch|api|all>]` with live progress.
  - *KR 1.3*: Add `openwiki graph [--format json|mermaid|dot]` to output interconnected knowledge nodes and edges.
  - *KR 1.4*: Add `openwiki token [status|set <provider>]` integrating seamlessly with `total-recall auth secret`.
  - *KR 1.5*: Add `openwiki lint [--fix]` to validate link integrity, orphaned hubs, and stale metadata across repositories.

- **Objective 2 (Bespoke Interactive UI Card)**: Author a high-density, multi-screen knowledge control center in `ui/card.js`.
  - *KR 2.1*: Screen 1 (`hubs`): Interactive Hub Browser & Reader with styled typography, frontmatter inspect, and markdown page viewer.
  - *KR 2.2*: Screen 2 (`search`): Live semantic search bar with instant snippet preview and concept filtering.
  - *KR 2.3*: Screen 3 (`graph`): Interactive SVG/Canvas visual topology graph of hubs, dependencies, and concepts.
  - *KR 2.4*: Screen 4 (`generate`): Single-repo and fleet documentation dispatcher with model selector and real-time execution feedback.
  - *KR 2.5*: Screen 5 (`config`): Engine parameters + Secure API Key management panel (`OPENROUTER_API_KEY` / `GOOGLE_API_KEY`) with one-click credential status and secure inline paste.
  - *KR 2.6*: Screen 6 (`lint`): Knowledge health dashboard with broken link detection and one-click validation.

- **Objective 3 (Total Recall Integration & Fleet Sync)**: Ensure 100% test coverage, sync with scaffold and global brain, and maintain 0-drift checksum validation.

---

## 3. Detailed Feature Specifications

### 3.1 CLI Enhancements
1. `total-recall openwiki search <query>`
   - Scans indexed hubs in cwd or across registered projects.
   - Extracts relevant headings, paragraphs, and linked concepts.
   - Outputs formatted markdown or JSON (`--json`).
2. `total-recall openwiki generate [options]`
   - Options: `--repo <name>`, `--path <dir>`, `--output <dir>`, `--focus <arch|api|guide>`, `--force`, `--json`.
   - Directly executes `vendor/openwiki.mjs` against the target repository.
3. `total-recall openwiki graph [options]`
   - Options: `--format <json|mermaid|dot>`, `--repo <name>`.
   - Parses internal wiki links (`[title](target.md)` and `[[wikilink]]`).
   - Builds adjacency matrix and outputs directed graph.
4. `total-recall openwiki token [status|set <provider>]`
   - Provider: `openrouter` (default) or `google`.
   - Reads or writes keys via `total-recall auth secret`.
5. `total-recall openwiki lint [options]`
   - Options: `--repo <name>`, `--fix`, `--json`.
   - Detects broken relative links, non-existent targets, empty frontmatter.

### 3.2 UI Card Enhancements (`ui/card.js`)
1. **Brand Identity**: Custom vector SVG amber knowledge emblem, slate-900 substrate, amber-500 accents, clean Newsreader/Inter font hierarchy, zero emojis, zero Winamp skeuomorphism.
2. **Navigation**: 6 dedicated screens (`hubs`, `reader`, `search`, `graph`, `generate`, `config`).
3. **Interactive Reader**: Allows clicking any hub in the list to slide into an elegant full-text reader with breadcrumbs, headings outline, and raw markdown toggle.
4. **Visual Graph**: SVG-based force/radial layout rendering wiki hubs as nodes with hover details and link lines.
5. **Token Panel**: Visual status badge for `OPENROUTER_API_KEY` and `GOOGLE_API_KEY` with input field and "Save to Auth Vault" action.

---

## 4. Non-Functional Requirements
- **Performance**: Instant search response (<50ms for local hub scans), smooth 60fps graph transitions with reduced-motion support.
- **Portability**: Uses existing bundled `vendor/openwiki.mjs`, no external C++ binaries, no runtime network calls required for local inspection.
- **Security**: Secret keys entered via UI or CLI are written securely via `auth secret set --stdin` and never echoed or persisted in plain text.

## TASK-CONTEXT-01 — per-task evidence provider

- **TC-R1** Declare a native `context-provider` module and a matching `openwiki context <task> --json` command. Return relevant workspace hub passages and bounded one-hop references, with current file paths, line ranges and content hashes.
- **TC-R2** Retrieval is read-only and bounded. Resolve paths inside the selected workspace, reject sensitive/generated paths and symlink escapes, and report missing/oversized referenced files. No generator, model setting, paid provider or vault write runs during retrieval.
- **TC-R3** Report actual lexical ranking, wiki generation/freshness and coverage. Generated hubs plus explicitly linked current source are not an all-repository semantic index. Core composes these results with semantic vault memory and mandatory rules under one measured wire budget.
- **TC-R4** Verify late-file matching, relevant link vicinity, stale/unknown generation, changed/deleted source, path escapes, CLI parity and plugin discovery. Existing project close-out obligations remain open.
- **TC-R5** Repair existing manifest parity for implemented `search`, `graph`, `generate`, `token` and `lint` commands using their actual flags/effects; verify the manifest against the executable command router. Do not declare unsupported `query`, `lint --fix` or `generate --focus` behavior.
- **TC-R6** Prefer task-relevant seed lines and linked current evidence. Report interrupted or unverified generation separately from a completed projection. A generic navigation hit cannot pull unrelated pages into task context.
- **TC-R7** Search nested workspace wiki pages within the provider's read limits and select their body text. Report the actual page count and resolve explicit local repository references to current source bytes.

- **OW-SCOPE** Let the operator explicitly choose registered wikis for passage search and topology. Keep the selected workspace as the default and label the result scope.

## OW-A5 Scheduled failure evidence

Keep the native generator's primary error and real process outcome in the existing refresh result. Bound error text and mask the credential supplied to the child. Place failed rows after routine rows so the scheduler can retain the current set of failures. Verify live wiki freshness only after a completed generation and page readback.

## DOCS-QS-01 — Quick-start acceptance

Link the owner explanation to a repeatable first workflow and a useful next workflow. Describe prerequisites, output, and the boundary between local reads, writes, and provider use. The evidence must say which behavior was actually exercised. See [Quick start and screenshot](../../../QUICKSTART.md#local-verification).
