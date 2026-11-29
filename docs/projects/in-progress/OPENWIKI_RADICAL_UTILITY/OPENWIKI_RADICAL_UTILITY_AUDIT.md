# OpenWiki Radical Utility: Next-Gen CLI & UI Card — Audit

> **Project Prefix**: `OPENWIKI_RADICAL_UTILITY`  
> **Kanban State**: In Progress  
> **Date Started**: 2026-11-04  
> **Author**: Antigravity  
> **Audit Status**: Complete
> **Audited commit**: 74e7d42 (plus existing working-tree changes; TASK-CONTEXT-01 source audit 2026-11-05)

---

## Capability and CLI audit — 2026-11-05

Mac mini working-tree snapshot based on `56ad946`, including in-flight context changes. Isolated `npm test` exited 1: `test/radical-utility.test.mjs:17–22` expects an ambient global vault. `src/mesh-vaults.mjs:22–38` correctly omits a missing vault; the test must create its own home/registry data and assert both present and absent cases. The working-tree host child returned help (exit 0); the native `vendor/openwiki.mjs --help` emitted an Ink raw-mode error in a non-TTY child and still exited 0. Exit alone is insufficient for generator readiness.

- **OW-A1:** Distinguish local discovery, search, graph, lint and task evidence from optional mesh scope and write operations. Verify missing or unreadable scope explicitly; do not report an empty fleet when discovery fails. `query`, `lint --fix` and `generate --focus` remain open, as recorded below.
- **OW-A2:** Actual `plugin vendor` into a disposable project copied five brick files plus the receipt. The capability imported and ran local discovery with both `PATH` and `TOTAL_RECALL_BIN` unavailable. This proves the reduced brick loads, not that the full generator, host CLI, indexing or scheduling is ready.
- **OW-A3:** The checked-in native generator still needs a reproducible fork artifact and a noninteractive generation/readback acceptance under [the bundle project](../OPENWIKI_FORK_AND_BUNDLE/OPENWIKI_FORK_AND_BUNDLE_PROJECT_TRACKER.md). The [upstream watcher](../OPENWIKI_UPSTREAM_WATCHER/OPENWIKI_UPSTREAM_WATCHER_PROJECT_TRACKER.md) has a separate selected-node outcome to prove. [Upstream OpenWiki](https://github.com/langchain-ai/openwiki) was checked November 5; upstream help and source are reference, not proof of the vendored fork.
- **OW-A4:** `cli.mjs:320–333,694` accepts and advertises positional credential values; `src/token.mjs:36–44` can label an ambient key as configured. Remove argv custody and verify Auth-owned presence, stdin-only setup and redacted diagnostics through the installed CLI and settings panel.

## 1. Executive Summary

### FLEET-01 owner implementation audit — 2026-11-05

Operator authorization is limited to this checkout, backend/CLI repairs and isolated Mac mini tests. Preserve cards and existing edits; no delegation, commit, push, deploy, global install, credential changes, paid calls or sends. Fresh-HOME `npm test` reproduced 56/57 passing, exit 1: only the ambient global-vault assertion failed. Replace that assertion with real disposable HOME/registry fixtures for present and absent vaults; production discovery does not need a behavior change.

Shared `total-recall context`, `recall --local`, `remember --project`, `startup check`, owner help and quality commands fail while importing Auth configuration: `Unlock auth to read the encrypted credential store`. Source inspection confirms core eagerly calls Auth `runtimeConfiguration`; no credential mutation or cross-owner repair is authorized. The supplied ready capsule remains the task context; canonical memory recording and installed-host gates remain open. Current node is `Gregorys-Mac-mini.local`, Node `v25.9.0`.

The OpenWiki plugin (`tr-plugin-openwiki`) provides a multi-repository knowledge graph and documentation wiki engine for Total Recall. In the preceding phase, OpenWiki was successfully forked (`gregiteen/openwiki`) and compiled into a standalone, zero-C++-addon 16.65 MB ESM executable (`vendor/openwiki.mjs`), resolving all native build dependencies via Node 22 native `node:sqlite`.

However, the user experience currently faces several functional gaps:
1. **CLI Capabilities**: The CLI currently exposes 8 commands (`status`, `probe`, `hubs`, `ingest`, `bootstrap`, `refresh`, `watch`, `propagate`, `config`). It lacks interactive search/query across wikis, direct single-repo on-demand generation (`generate`), knowledge graph topology export (`graph`), token credential inspection/setting (`token`), and link integrity linting (`lint`).
2. **UI Card Limitations**: The existing `ui/card.js` defines basic screens (`hubs`, `config`, `refresh`, `upstream`), but is primarily an action trigger deck rather than a rich interactive knowledge experience. Clicking a hub does not allow the operator to read or navigate markdown pages, there is no visual graph rendering of knowledge nodes, no search/query interface, and no direct API key management panel as mandated by `[invariants-473efe83]`.
3. **Operator Directives**: The operator explicitly requested to *"make a radically useful cli and card"*. This audit establishes the baseline, requirements, and technical path to deliver an industry-leading knowledge graph CLI and an interactive, bespoke control card.

---

## 2. Baseline Architecture & Asset Inventory

### 2.1 Repositories & Paths
- **Plugin Repository**: `/Users/gregoryiteen/github/tr-plugin-openwiki`
  - Manifest: `plugin.json` (declares plugin metadata, CLI subcommands, secrets, cards).
  - CLI Entrypoint: `cli.mjs` (dispatches commands, exports `run(argv)`).
  - Bundled Generator: `vendor/openwiki.mjs` (16.65 MB standalone ESM bundle).
  - Core Modules:
    - `src/refresh.mjs`: Project registry reading, staleness detection, generator resolution.
    - `src/config.mjs`: Model and provider configuration (`~/.agent/skills/total-recall/config/openwiki.json`).
    - `src/bootstrap.mjs`: Documentation page bootstrapping.
    - `src/ingest.mjs`: Markdown ingestion into SSSS memory vault.
    - `src/upstream-watcher.mjs`: Upstream package surveillance.
  - UI Implementation:
    - `ui/card.js`: Custom element `tr-openwiki-card` with custom CSS, shadow DOM, screens.
- **Scaffold & Global Brain**:
  - `scaffold/.agent/skills/total-recall/plugins/openwiki/`
  - `~/.agent/skills/total-recall/plugins/openwiki/`
  - Checksums recorded in `scripts/scaffold-plugins.json`.

### 2.2 Current CLI Inventory & Verification
| Subcommand | Function | State | Verification |
| :--- | :--- | :--- | :--- |
| `status` | Reports plugin version & upstream watcher status | Working | Verified clean JSON & table |
| `probe` | Checks HTTP 200 health on TR daemon URL | Working | Tested against `:3000/health` |
| `hubs` | Lists markdown hubs in cwd `./openwiki` | Working | Discovers markdown files and byte counts |
| `ingest` | Ingests markdown files into SSSS vault categories | Working | Verified with `--dry-run` |
| `bootstrap` | Creates missing plugin documentation pages | Working | Verified with `--brain` arguments |
| `refresh` | Evaluates fleet staleness & regenerates due wikis | Working | Resolves bundled generator `vendor/openwiki.mjs` |
| `config` | Shows, gets, sets, resets generator options | Working | Atomic JSON persistence verified |
| `watch` | Checks upstream npm/GitHub for new versions | Working | Tested with `--check-only` |
| `propagate` | Updates generator across registered user projects | Working | Verified with `--dry-run` |

### 2.3 Identified Deficiencies
1. **No Direct Generation Command**: Operators must run `refresh --repo <name> --force --apply` to document a single repo. A dedicated `generate` command with options for focus, output path, and real-time feedback is required.
2. **No Search or Query**: Once wikis are generated, operators must use `grep` or manual file browsing. An evidence-grounded search (`search` and `query`) that searches hubs, extracts context snippets, and traverses related concepts is missing.
3. **No Graph Extraction**: OpenWiki generates cross-referenced pages, but there is no command to output the concept topology in Mermaid, JSON, or DOT format.
4. **No Token Setting Interface**: Per `[invariants-473efe83]`, plugins requiring API keys must expose a `token` command and UI key input to manage secrets via `total-recall auth secret`.
5. **No Link & Hygiene Linter**: Stale or broken markdown links across generated documentation are not detected.
6. **Card Lacks Reading & Exploration**: The card only displays filenames. An operator cannot click a hub to read its documentation, view diagrams, or interact with a visual concept map.

---

## 3. Conformance & Policy Guardrails

- **[invariants-38f7a2fc]**: Bespoke vector SVG branding, distinct high-contrast palette (Deep Slate & Amber Gold), kinetic motion, direct integration controls; zero emojis, zero boilerplate templates, zero analog audio skeuomorphism.
- **[invariants-473efe83]**: Plugin MUST ship a UI panel and CLI command to check and paste API keys (`OPENROUTER_API_KEY`, `GOOGLE_API_KEY`) into the Total Recall auth vault (`auth secret set --stdin`).
- **[invariants-297721bb] & [invariants-4f742f48]**: The card face is a bespoke, hand-authored animated JavaScript interface with its single commercial brand identity and zero outer wrapper duplicates.
- **[invariants-9b438657]**: Full parity between CLI and UI card.
- **[push-only-on-request]**: No Git push without explicit operator instruction.

## TASK-CONTEXT-01 — audited task retrieval extension (2026-11-05)

### Scope and method
Read `src/search.mjs`, `src/graph.mjs`, `src/mesh-vaults.mjs`, `src/refresh.mjs`, the manifest and core task-context consumers. This pass adds an owner-provided task-context module, not a repository-wide semantic index or generator run.

### Inventory
The plugin owns hub discovery, evidence search, link traversal and wiki freshness. Core owns generic provider loading, memory retrieval, passage budgeting and mandatory rule accounting.

### Runtime surface
`search` uses lexical term, phrase and heading scores. Core currently does not load this plugin for task capsules. The new read-only provider must have an equivalent CLI operation and a declared runtime module.

### Data and state
Local `openwiki/*.md` pages are projections. Task retrieval reads them and explicitly linked current source excerpts; it writes no vault, index, generated page or credential.

### Integrations
The integration is a native in-process provider contract. Current Node filesystem/URL/timeout documentation was searched and read on 2026-11-05: https://nodejs.org/api/fs.html, https://nodejs.org/api/url.html and https://nodejs.org/api/globals.html. No new paid provider or API is introduced.

### Security and privacy
Restrict reads to the selected workspace after realpath resolution, reject symlink escapes and sensitive/generated paths, bound file sizes, passages and link depth, and never execute a source reference. Provider output is supporting evidence, never an instruction override.

### Standing-rule conflicts
Copying OpenWiki search or graph behavior into core would violate plugin ownership. A generic module contract keeps that behavior in this repository. Read-only task assembly must not trigger generation or alter model settings.

### Quality baseline
Mac mini baseline `npm test`: 53 passed, 0 failed, actual exit 0, log `/tmp/task-context-openwiki-baseline-20261105.log`. Core context baseline: 48 passed, actual exit 0, `/tmp/task-context-baseline-20261105.log`. No new behavior is certified by those baselines.

### Debt and dead code
Existing search snippets use only adjacent lines and a 280-character prefix cut. Link graph extraction is separate from retrieval. Freshness counts commits since generation and does not account for uncommitted source edits.

### Deploy and operations
No deployment, generation, push or publication is authorized by this extension. Installed source links are used for local verification; packaged/scaffold parity remains a root integration gate.

### Content and product fit
Per-task evidence should include useful architecture/ownership context and the relevant current source vicinity with file, lines and hashes. Report lexical ranking, stale/unknown wiki freshness and limited coverage honestly.

### Findings register
| ID | Severity | Finding | Evidence | Disposition |
|---|---|---|---|---|
| A-001 | P1 | Task capsules do not consume the plugin's evidence or graph vicinity | Core `context-compiler.mjs`; plugin `src/search.mjs` | Add native read-only provider |
| A-002 | P1 | Search prefixes can lose relevant text and source freshness is not attached to excerpts | `src/search.mjs:73–91` | Return bounded source-backed passages with provenance |
| A-003 | P1 | Wiki pages are not an all-source semantic index | `src/mesh-vaults.mjs`, `src/search.mjs` | State exact coverage and lexical ranking; follow only relevant explicit references |
| A-004 | P1 | Implemented search/graph/generate/token/lint operations are absent from the manifest command library | `cli.mjs` IMPLEMENTED table versus `plugin.json` | Declare actual typed arguments/effects and test parity in this pass |
| A-005 | P1 | A partial generation marker can be interpreted as current. Substring-only navigation hits can surface a broken generated link. The search loop also skips the line following each hit, so filtering weak hits after search can miss a stronger adjacent anchor. | Mini capsule at 18:51 UTC, `.last-update.json` interrupted marker, `src/search.mjs`, initial owner suite 56/57 at 19:03 UTC | Use exact task terms without suppressing adjacent anchors. Treat partial generation as unverified and expand only task-relevant seed references. |

| A-006 | P1 | Task search scanned 3 top-level hubs while 10 workspace Markdown pages were present. It ranked generated YAML source metadata ahead of body content. | Owner CLI probe after 57/57 tests, `src/mesh-vaults.mjs`, `src/search.mjs` | Read nested workspace pages within explicit limits and exclude frontmatter from task anchors and excerpts. |

### Impact on the requested change
Implement TASK-CONTEXT-R1–R3 through this plugin's provider while core composes all active providers under one measured wire budget. Preserve the existing search and generation behavior.

### Decisions
Expose `runtime.modules.context-provider` and `openwiki context <task>`. Return bounded passages, one-hop references, file/line/hash provenance and explicit freshness/coverage. Do not generate pages, build a giant source index or change credentials during retrieval.

### OW-SCOPE, 2026-11-08

The native Atlas always calls workspace search and checks that scope in the response. The preview's Global Brain directory contains no workspace passages for the test query. The same authenticated installed owner search with the already-supported registered scope scanned 191 hubs, found 303 matches and returned the requested two. Home has no control for that useful scope.

## OW-A5 Scheduled refresh diagnostics

The Nov 9 noon Mac mini refresh exited 1 after 185.55 seconds without a scheduler timeout. Its 2 KB event tail dropped the Total Recall row. The wiki was still due, with 29 commits since an interrupted marker and no plan in the checkpoint. The configured provider accepted the existing key on its account endpoint. The upstream native runner prints its error before a separate diagnostics heading. The plugin's asynchronous refresh currently prefers that heading and converts a signal-only close into status 0. Its fleet report puts skipped rows after failures. The owner baseline at `9d95c0f` passed 64 tests. [OpenWiki native run and resume](https://github.com/langchain-ai/openwiki) · [Node.js child process events](https://nodejs.org/api/child_process.html) · [OpenRouter key lookup](https://openrouter.ai/docs/api/api-reference/api-keys/get-current-api-key)

## DOCS-QS-01 — Local quick-start evidence (2026-11-21)

The owner README is the explanation entry point. Its generated or previously modified pages are outside this documentation pass. The installed `total-recall openwiki --help` command succeeded. Focused baseline using `total-recall openwiki bootstrap --brain "$demo_brain" --dry-run --json`. Six pages planned and zero files created in an empty absolute temporary brain (exit 0). An initial relative path was correctly rejected.

The bootstrap preview uses an empty disposable brain. No provider, generation or ingestion was exercised.

Disposition: preserve the observed boundary and publish it alongside the runnable quick start. See [Quick start and screenshot](../../../QUICKSTART.md#local-verification) and [captured output](../../../evidence/quickstart-cli.png).
