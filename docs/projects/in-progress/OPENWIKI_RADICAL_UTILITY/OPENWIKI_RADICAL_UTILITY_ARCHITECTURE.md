# OpenWiki Radical Utility: Next-Gen CLI & UI Card — Architecture

> **Project Prefix**: `OPENWIKI_RADICAL_UTILITY`  
> **Kanban State**: In Progress  
> **Date Started**: 2026-11-04  
> **Author**: Antigravity  
> **Based on PRD**: `OPENWIKI_RADICAL_UTILITY_PRD.md`  

---

## Capability path and boundaries

The installed CLI binds the owner modules for local read and explicit write operations. The optional mesh scope delegates to Mesh and distinguishes transport failure from a real empty result. Keep content bootstrap and read-only brick exports apart from generation, watch, refresh, ingest and provider/Auth paths. The native generator needs a non-TTY command contract and source/rebuild provenance, and an owner result is healthy only after output/receipt readback.

The settings panel and CLI share the Auth owner boundary. Accept credentials over stdin only after checking the configured provider; status projects metadata and never infers installed Auth from ambient environment.

## 1. System Topology & Module Structure

FLEET-01 isolation uses child processes with explicit disposable HOME, registry, plugin-state and credential-free environment. Exercise the real local discovery implementation; do not change its production default or touch the in-flight mesh/context/card implementation.

```
tr-plugin-openwiki/
├── cli.mjs                       # Unified CLI Router & Subcommand Dispatcher
├── plugin.json                   # Plugin Manifest & Command Declarations
├── src/
│   ├── bootstrap.mjs             # Documentation page bootstrapping
│   ├── config.mjs                # Generator & provider configuration
│   ├── generate.mjs              # NEW: Targeted single-repo & topic generator
│   ├── graph.mjs                 # NEW: Markdown link parser & topology extractor
│   ├── ingest.mjs                # SSSS memory vault ingestion
│   ├── lint.mjs                  # NEW: Wiki link integrity & health checker
│   ├── refresh.mjs               # Fleet staleness detector & bundled generator resolver
│   ├── search.mjs                # NEW: Local & cross-repo evidence search engine
│   ├── token.mjs                 # NEW: Auth plugin secrets store integration
│   └── upstream-watcher.mjs      # Upstream release surveillance
├── ui/
│   ├── card.js                   # Bespoke Multi-Screen Web Component (`tr-openwiki-card`)
│   └── DESIGN.md                 # Typography, palette, kinetic design specifications
└── vendor/
    └── openwiki.mjs              # 16.65 MB Standalone ESM Generator Bundle
```

---

## 2. Core Module Architecture

### 2.1 Search Engine (`src/search.mjs`)
- **Indexing**: Scans markdown hubs in `./openwiki` or registered project directories.
- **Parsing**: Extracts YAML frontmatter, headings (`#`, `##`, `###`), and content paragraphs.
- **Matching**: Case-insensitive multi-term scoring with fuzzy heading matches and evidence passage extraction.
- **Traversal**: Identifies cross-referenced wiki pages and returns secondary related concepts.

### 2.2 Graph & Topology Extractor (`src/graph.mjs`)
- **Link Extraction**: Regex parsing of Markdown links `[Anchor](path.md)` and wikilinks `[[Concept]]`.
- **Adjacency Matrix**: Maps source documents to target documents.
- **Topology Formats**:
  - `json`: `{ nodes: [{ id, label, type, size }], edges: [{ from, to, label }] }`
  - `mermaid`: `graph TD\n  NodeA["Overview"] --> NodeB["Architecture"]`
  - `dot`: Graphviz DOT syntax.

### 2.3 Targeted Generator (`src/generate.mjs`)
- Wraps `resolveGenerator()` from `src/refresh.mjs` (targeting `vendor/openwiki.mjs`).
- Executes child process with Node 22 native sqlite environment.
- Supports parameters: `--repo <name>`, `--path <dir>`, `--output <dir>`, `--focus <arch|api|quickstart>`.
- Pipes stdout/stderr cleanly with structured progress updates.

### 2.4 Token & Secret Manager (`src/token.mjs`)
- Connects to Total Recall global secrets store via `total-recall auth secret`.
- **Subcommands**:
  - `status`: Checks if `OPENROUTER_API_KEY` and `GOOGLE_API_KEY` are configured.
  - `set <provider> [--key <key>]`: Pipes secret securely into `auth secret set <KEY> --stdin`.
- Prevents raw key exposure in CLI output or logs.

### 2.5 Link & Health Linter (`src/lint.mjs`)
- Validates all markdown links in hub directories:
  - Resolves relative file paths against the repository root.
  - Identifies dead links (e.g. `[Database Schema](./schema.md)` when `schema.md` does not exist).
  - Flags orphaned documentation pages (pages not linked from `index.md` or `overview.md`).
  - Reports integrity percentage and structured issues list.

---

## 3. UI Card Architecture (`ui/card.js`)

### 3.1 Custom Element & Lifecycle
- Tag name: `tr-openwiki-card`
- Shadow DOM encapsulated styles and templates.
- State:
  - `activeScreen`: `'hubs' | 'reader' | 'search' | 'graph' | 'generate' | 'config' | 'lint'`
  - `hubs`: array of discovered hubs
  - `selectedHub`: currently active hub for reading
  - `searchQuery`: active search string
  - `searchResults`: matched passages
  - `graphData`: nodes and links for SVG rendering
  - `tokenStatus`: `{ openrouter: boolean, google: boolean }`

### 3.2 Bespoke Screen Specifications
1. **Hubs & Reader**:
   - Split view or breadcrumb navigation: hub cards with line counts and status.
   - Clicking opens the full-fidelity Markdown Reader with styled headings, code blocks, and metadata tags.
2. **Interactive Topology Graph**:
   - Hand-authored SVG rendering of knowledge nodes with animated links, hover tooltips, and click-to-open.
   - Zero external D3/three.js dependencies; pure responsive SVG canvas.
3. **Search & Locate**:
   - Filter bar with instant typing response.
   - Evidence snippet cards highlighting matched terms with file origin and line numbers.
4. **Generator & Fleet Refresh**:
   - Repo selector, focus chips (`Full Wiki`, `Architecture`, `APIs`), and "Generate Wiki" action button.
   - Live streaming terminal readout of generator output.
5. **Config & Token Vault**:
   - Model presets: `DeepSeek Chat`, `DeepSeek Flash`, `Qwen 2.5 Coder`, `Gemini Pro`.
   - Secret Vault Deck: Status badges for `OPENROUTER_API_KEY` and `GOOGLE_API_KEY` with secure password input and "Save to Auth Vault" button.
6. **Lint & Hygiene**:
   - Overall health score gauge (0-100%).
   - Broken links table with target path and offending line number.

---

## 4. Verification & Testing Strategy
- Unit tests for all new modules (`test/search.test.mjs`, `test/graph.test.mjs`, `test/token.test.mjs`, `test/lint.test.mjs`, `test/generate.test.mjs`).
- UI card tests validating DOM elements, zero mock data, and full screen parity (`test/card-radical.test.mjs`).
- Fleet sync tests ensuring `scripts/scaffold-plugins.json` and `scaffold/` remain in 100% agreement.

## TASK-CONTEXT-01 — native evidence composition

`src/context-provider.mjs` owns workspace hub discovery, lexical passage selection, explicit Markdown/wikilink one-hop vicinity and wiki/source provenance. It exports `retrieveContext({task, projectRoot, limit, maxChars, signal})`, returning `{candidates, diagnostics, coverage}`. Each candidate carries a stable id, title, extractive text, bounded score and source `{path, startLine, endLine, hash, kind, stale}`; related excerpts name their parent and expansion reason.

The manifest declares this module as `runtime.modules.context-provider`. Core discovers enabled providers generically, resolves their declared files through the existing plugin loader, and composes their evidence with vault memory. No OpenWiki adapter or special-case plugin name belongs in core. `openwiki context <task> --json` calls the same owner module.

Only current-workspace pages and source explicitly referenced by selected passages are read. Realpath containment, sensitive/generated path exclusions, file-size limits, candidate limits and one-hop traversal bound the operation. Freshness combines the existing generation marker with dirty-working-tree evidence; source excerpts carry hashes of the current bytes. No state is written and no generation or model API is called.

The command manifest mirrors the existing executable search/graph/generate/token/lint parsers, including real workspace/mesh scope, provider and output flags. Read operations remain read; generation and credential writes remain write. Unsupported planned flags remain absent.

The provider requests exact task-term matches from the owner search without suppressing adjacent anchors. Link expansion follows references on the matched line and ranks a linked passage behind its seed. The provider reports incomplete generation from the owner's existing run marker checks, and current source excerpts retain their own freshness and content hash.

Task-only hub discovery traverses nested wiki directories under bounded page, depth and byte limits. The search and excerpt reader exclude YAML frontmatter from evidence. Relative and `repo://` source references share the same workspace containment checks.

Atlas passes the existing `--all-vaults` option only after scope selection. The same runner validates the returned scope and clears old results on changes. Workspace hub indexing remains separate.

## OW-A5 Diagnostic ownership

OpenWiki owns the child exit and per-repository report. Preserve native stderr before diagnostic headings and distinguish a signal from exit 0. Use the existing report and scheduler receipt contract. Retain current generation, checkpoint and credential routing.

## DOCS-QS-01 — Workflow evidence boundary

The owner README links to authored documentation under `docs/`. The quick start describes local execution separately from configured runtime behavior. The bootstrap preview uses an empty disposable brain. No provider, generation or ingestion was exercised. The capture is stored once and linked from the [Quick start and screenshot](../../../QUICKSTART.md#local-verification).
