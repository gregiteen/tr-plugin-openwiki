> **Moved here 2026-11-05 from Total Recall core** (Greg: plugin work lives in the plugin's repository). The record it came from is `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/OPENWIKI_RADICAL_UTILITY`. Core dependencies are tracked in `total-recall/docs/projects/in-progress/TOTAL_RECALL_LAUNCH_PLAN`.

# OpenWiki Radical Utility: Next-Gen CLI & UI Card — Project Tracker

> **Project Prefix**: `OPENWIKI_RADICAL_UTILITY`  
> **Kanban State**: In Progress (reopened 2026-11-05; see close-out)  
> **Date Started**: 2026-11-04  
> **Date Completed**: 2026-11-04  
> **Author**: Antigravity  
> **Based on Audit & Plan**: `OPENWIKI_RADICAL_UTILITY_AUDIT.md`  

---

## 1. Workstream Status

| Workstream | Priority | Owner | Status | Details |
| :--- | :--- | :--- | :--- | :--- |
| **WS1: All-Vaults & Mesh Execution Engine** | P0 | Antigravity | Complete | Multi-vault reader (`project-registry.json` + global) and dynamic mesh router using `total-recall mesh` (zero hardcoded user configs/IPs). |
| **WS2: Core CLI Radically Useful Commands** | P0 | Antigravity | Complete | Implemented `search`, `graph`, `token`, `lint`, and `generate` subcommands with multi-vault & mesh flags across all 113+ hubs. |
| **WS3: Bespoke Multi-Screen UI Card** | P0 | Antigravity | Complete | Interactive 9-screen custom web component with reader, topology visualizer, mesh & all-vaults switcher, and auth vault. Zero emojis, >=44px touch targets. |
| **WS4: Unit Tests & Verification** | P0 | Antigravity | Complete | Test suites in `test/radical-utility.test.mjs`; 52/52 tests pass (100%). |
| **WS5: Scaffold & Brain Synchronization** | P0 | Antigravity | Complete | Synced to `scaffold/` and `~/.agent`, 262 pinned files verified with 0 drift via `sync-scaffold-plugins.mjs`. |

---

## 2. Checklist

- [x] **WS1: All-Vaults & Mesh Execution Engine**
  - [x] Implement `src/mesh-vaults.mjs`: dynamically discovers all registered project vaults, global vault, and mesh nodes via `mesh status` (`self: true`).
  - [x] Support `--all-vaults` across search, hubs, graph, and linting.
  - [x] Support `--node <node>` and dynamic mesh execution without hardcoded user configs.
- [x] **WS2: Core CLI Radically Useful Commands**
  - [x] Implement `src/search.mjs` with snippet highlighting, term scoring, and cross-vault indexing.
  - [x] Implement `src/graph.mjs` with Mermaid, JSON, and DOT output formats.
  - [x] Implement `src/token.mjs` connecting to `total-recall auth secret`.
  - [x] Implement `src/lint.mjs` validating links across all hubs and computing health scores.
  - [x] Implement `src/generate.mjs` wrapping the bundled generator with real-time feedback.
  - [x] Register all verbs in `cli.mjs` and update `plugin.json` manifest.
- [x] **WS3: Bespoke Multi-Screen UI Card**
  - [x] Author `ui/card.js` with:
    - [x] Screen 1: `hubs` (Hubs Explorer & Live Markdown Reader)
    - [x] Screen 2: `search` (Evidence Search across All Vaults & Mesh)
    - [x] Screen 3: `graph` (Interactive SVG Knowledge Topology Graph)
    - [x] Screen 4: `generate` (Targeted Generator & Mesh Fleet Dispatcher)
    - [x] Screen 5: `refresh` (Fleet Staleness Evaluator)
    - [x] Screen 6: `token` (Engine Settings & Auth Vault Panel per invariants-473efe83)
    - [x] Screen 7: `lint` (Wiki Link Health & Dead Reference Inspector)
    - [x] Screen 8: `upstream` (Surveillance & Propagate)
    - [x] Screen 9: `config` (Model Presets & Token Bounds)
    - [x] Vault & Mesh Scope Switcher header control.
- [x] **WS4: Unit Tests & Verification**
  - [x] Add unit tests for `search`, `graph`, `token`, `lint`, and `discoverLocalVaults`.
  - [x] Add UI card tests asserting 9 screens, scope switcher, SVG crest, zero emojis, and >=44px touch targets.
  - [x] Run full test suite and assert 100% pass (52/52 passed).
- [x] **WS5: Scaffold & Brain Synchronization**
  - [x] Sync changes to `scaffold/` and `~/.agent`.
  - [x] Pin checksums via `node scripts/sync-scaffold-plugins.mjs` (262 pinned files, 0 drift).
  - [x] Verify live execution via `total-recall openwiki search "vault" --limit 3`.

---

## Transferred from Total Recall core, 2026-11-05: close-out

This tracker read Complete, but the PRD asks for more than shipped. Checked 2026-11-05 against `total-recall openwiki --help` and `src/lint.mjs`:

- [ ] KR 1.1: `openwiki query <question>` does not exist. Only `search` shipped.
- [ ] KR 1.5: `openwiki lint --fix` does not exist.
- [ ] KR 1.2: `openwiki generate --focus` does not exist.
- [ ] Inspect the 9-screen card live in the host at phone and desktop widths. Tests alone back the current claim.
- [ ] Reconcile `src/mesh-vaults.mjs` and the 9 screens with the Architecture, which still describes 6.

Kanban state returned to In Progress until these close.

## Capability and CLI gate

- [ ] **OW-A1:** Fix test dependence on a preexisting global vault; prove local CLI and task evidence in a clean installed brain, with missing and unreadable scopes.
- [ ] **OW-A2/3:** Prove native generator and explicit ingest/readback. Link the matching [bundle](../OPENWIKI_FORK_AND_BUNDLE/OPENWIKI_FORK_AND_BUNDLE_PROJECT_TRACKER.md) and [watcher](../OPENWIKI_UPSTREAM_WATCHER/OPENWIKI_UPSTREAM_WATCHER_PROJECT_TRACKER.md) evidence; a working reduced brick is separate.
- [ ] Preserve the card project and verify its controls only after the corresponding CLI workflow passes.

- [ ] **OW-A4:** Replace positional token input with verified Auth-only stdin setup, no ambient status fallback, and redacted CLI/settings failure handling.

## OW-A5 Scheduled refresh diagnostics

- [x] Verify the native error and signal readback and keep failures at the end of the fleet report.
- [ ] Complete the Total Recall repository refresh and verify the generated pages and completion marker.

## ✅ Phase 2: Quick-start walkthrough

Goal: document the local workflow and capture evidence for the supported path.

- [x] DOCS-QS-01. Add an owner guide with command syntax, safe first run, expected result, and effect boundaries. [Quick start and screenshot](../../../QUICKSTART.md#local-verification).
- [x] Capture actual CLI or owner-fixture output and link it from the guide. [captured output](../../../evidence/quickstart-cli.png).

### Verification log

- 2026-11-21 — `total-recall openwiki bootstrap --brain "$demo_brain" --dry-run --json`. Six pages planned and zero files created in an empty absolute temporary brain (exit 0). An initial relative path was correctly rejected.

## Action Log

### FLEET-01 owner execution

- [ ] Replace ambient HOME dependence with disposable present/absent vault and registry tests.
- [ ] Run isolated scoped owner suite on the Mini; record exact fixes, counts and exits.
- [ ] Installed-host and canonical-memory gates: shared CLI currently fails in eager Auth configuration import; no cross-owner or credential mutation authorized.

### TASK-CONTEXT-01 (TC-R1–TC-R4)

- [x] Audit existing retrieval and owner boundaries; record actual Mini baseline (53/53, exit 0).
- [ ] Implement native task-context provider and matching CLI declaration.
- [ ] Verify relevant source vicinity, freshness/provenance, containment and bounded composition.
- [ ] Record focused and owner test results; preserve earlier close-out obligations.
- [ ] Repair A-004 manifest parity for implemented search/graph/generate/token/lint operations (TC-R5).
- [ ] Verify A-005 relevance and incomplete generation diagnostics (TC-R6).
- [ ] Verify nested page coverage, body-only evidence and repository source provenance (TC-R7).

### Historical and current actions

- `2026-11-04T03:06:00-07:00` — **Antigravity**: Initialized project `OPENWIKI_RADICAL_UTILITY`. Authored AUDIT, PRD, ARCHITECTURE, and DEVELOPMENT_PLAN.
- `2026-11-04T03:08:00-07:00` — **Antigravity**: Implemented `src/mesh-vaults.mjs` dynamically querying `total-recall mesh status` to inspect mesh peers and detect local node (`self: true`) with zero hardcoded user configs, IPs, or hostnames.
- `2026-11-04T03:09:00-07:00` — **Antigravity**: Implemented `src/search.mjs` (cross-vault evidence passage search), `src/graph.mjs` (Mermaid/DOT/JSON topology extraction), `src/token.mjs` (auth secrets store integration), `src/lint.mjs` (link hygiene and health score audit), and `src/generate.mjs` (targeted on-demand wiki generator).
- `2026-11-04T03:11:00-07:00` — **Antigravity**: Wired all new subcommands into `cli.mjs` and `plugin.json`. Verified all 13 subcommands via `total-recall openwiki status`.
- `2026-11-04T03:14:00-07:00` — **Antigravity**: Authored bespoke multi-screen `ui/card.js` with live markdown document reader, interactive SVG topology visualizer, live evidence search, auth vault token manager, and scope switcher (`Current Workspace` vs `All Vaults`).
- `2026-11-04T03:15:00-07:00` — **Antigravity**: Authored `test/radical-utility.test.mjs`. Ran test suite in `tr-plugin-openwiki`: 52 of 52 tests pass (100%).
- `2026-11-04T03:16:00-07:00` — **Antigravity**: Synced plugin to `scaffold/` and `~/.agent`. Executed `sync-scaffold-plugins.mjs`: 0 drift across 262 pinned files. Verified live global CLI execution across all vaults (113 hubs discovered in milliseconds).
- `2026-11-04T03:19:00-07:00` — **Antigravity**: Configured daemon automated scheduled background refresh task (`*/30 * * * *`, command `auto-refresh`, 10-minute timeout) in `plugin.json` and implemented `auto-refresh` in `cli.mjs`.
- `2026-11-04T03:20:00-07:00` — **Antigravity**: Root-caused and resolved vendor bundle skills discovery path error (`../../skills` ENOENT when run in isolation) by packaging openwiki vendor skills into `vendor/skills` and adding resilient discovery handling in `vendor/openwiki.mjs`.
- `2026-11-04T03:21:00-07:00` — **Antigravity**: Added unit tests in `test/radical-utility.test.mjs`; 53/53 tests pass (100%). Synced to scaffold and brain; 264 pinned files verified with 0 drift via `sync-scaffold-plugins.mjs --check`. Registered scheduled task verified via `total-recall plugin info openwiki`.
- `2026-11-05T01:20Z` — Claude Opus 5.5 (Claude Code, Mac mini): Moved `OPENWIKI_RADICAL_UTILITY` here from Total Recall core and recorded close-out items. Plan documents only; no source changed.
- `2026-11-05T03:49Z` — Codex acceptance_plan_audit: Read all five owner documents and retrieval/graph/freshness sources; verified 9 live workspace hubs, due generation (2 commits since), local semantic vault availability and absence of a repository-wide source vector index. Updated AUDIT → PRD → ARCHITECTURE → DEVELOPMENT_PLAN → PROJECT_TRACKER for TASK-CONTEXT-01 before source changes. Owner baseline `npm test`: 53/53, actual exit 0 (`/tmp/task-context-openwiki-baseline-20261105.log`); core baseline 48/48 supplied by root (`/tmp/task-context-baseline-20261105.log`).
- `2026-11-05T04:03Z` — Codex acceptance_plan_audit: Found existing CLI/manifest disagreement for five implemented operations. Root directed repair in this pass; recorded A-004 and TC-R5 sequentially in all five owner documents before changing command declarations. No unsupported planned operation is claimed.
- `2026-11-05T22:25:12Z` — Codex: Audited FLEET-01 on the Mac mini; isolated npm test exit 1; native non-TTY help error exited 0; reduced brick verified without host. Recorded open owner verification and kept card work.
- `2026-11-05` — Codex FLEET-01: Read owner five-file plans and current CLI/source boundaries. Reproduced isolated package baseline 56/57, exit 1. Read official Ink/Node/esbuild documentation; recorded owner-only authorization and shared Auth import failures in AUDIT → PRD → ARCHITECTURE → DEVELOPMENT_PLAN → PROJECT_TRACKER before source changes. No preflight receipt, credentials, card or fork changed.
- `2026-11-05T23:47Z` — Codex, Mac mini. `npm test` passed 64/64. Disposable HOME discovers only the scoped projects and refuses to imply a global vault. The rebuilt generator returns native headless help and invalid-argument failure. Paid generation, real ingestion and scheduled receipts remain separate gates.

- `2026-11-08T23:22Z` — Codex. Authenticated Global Brain hubs, search and graph returned valid scoped responses. The Global Brain search found no matching workspace passages. Installed owner checkout search returned eight results from 13 matches across two actual wiki hubs. Sixteen page blocks cover 16/16 operations and 37 bindings. External generation and writes are separate from these reads.

- `2026-11-08T23:32Z` — Codex. Audited and planned OW-SCOPE in the five owner docs. Authenticated all-registered search found 303 matches across 191 hubs, a proven workflow that the native Atlas could not select.

- `2026-11-08T23:34Z` — Codex. OW-SCOPE verified. Native DOM switched from the actual empty workspace search to authenticated registered search and rendered eight cited results and twelve edges. The registered topology reported 191 pages, 185 links and 102 unlinked pages. Owner suite passed 66/66. Sixteen page blocks cover all sixteen operations and 40 bindings.

- `2026-11-09T19:25Z` — Codex, Mac mini. Opened OW-A5 in the five-file plan and saved `facts-2781cbe9`. Baseline passed 64/64. The noon receipt hit its output cap. Auth provider key readback passed. The actual planner exception and a completed refresh remain unverified.
- `2026-11-09T19:26Z` — Codex, Mac mini. Both child-process regressions failed before the fix. The candidate preserved the primary error, redacted the supplied credential, reported a signaled child as failed and moved failed rows after routine ones. The full owner suite passed 66/66. The read-only candidate confirmed Total Recall still due at 29 commits. A live targeted generation and page verification remain open pending authorization for the configured metered route.

| Timestamp (UTC) | Agent | Action / files or commands | Result | Evidence |
| --- | --- | --- | --- | --- |
| 2026-11-21T07:54:30Z | Codex | DOCS-QS-01 owner README, guide, local command, and linked capture | Six pages planned and zero files created in an empty absolute temporary brain (exit 0). An initial relative path was correctly rejected. | [Quick start and screenshot](../../../QUICKSTART.md#local-verification) · [captured output](../../../evidence/quickstart-cli.png) |
