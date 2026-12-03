# OPENWIKI_CARD — Audit

> **Project Prefix**: `OPENWIKI_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Audit Status**: Complete
> **Audited commit**: 650ffcb1daaf348398148caa81547500a4d22d0c

---

## Process note
None. Audit is written first before any subsequent documents or code modifications.

The November 5 owner re-audit is in [Radical Utility](../OPENWIKI_RADICAL_UTILITY/OPENWIKI_RADICAL_UTILITY_AUDIT.md#capability-and-cli-audit--2026-11-05). The current isolated suite found a global-vault assumption, and the native generator's non-TTY help emitted an error despite exit 0. Historical card results below do not certify the capability.

## 1. Scope and method
- **Request being audited for:** Eradicate legacy card template containing hardcoded mock hubs, terminal output text sinks (`#card-out`), unreferenced dashboard tokens, and raw CSS hex values. Replace with an authentic, purpose-built Knowledge Graph & Ingestion console.
- **Repositories / paths in scope:** `/Users/gregoryiteen/github/tr-plugin-openwiki/ui/card.js`, `/Users/gregoryiteen/github/tr-plugin-openwiki/ui/DESIGN.md`, `/Users/gregoryiteen/github/tr-plugin-openwiki/test/`.
- **Out of scope:** Core knowledge graph ingestion and page bootstrap logic (`src/ingest.mjs`, `src/bootstrap.mjs`).
- **Audit method:** Full source reading, AST pattern search, CLI execution tests, and `record.mjs` validator analysis.

## 2. Inventory
| Area | Path | Size | Authored / generated | Tracked in git |
|---|---|---|---|---|
| Card Face | `ui/card.js` | 13.9 KB | Authored (legacy template) | Tracked |
| Design Tokens | `ui/DESIGN.md` | 512 B | Authored | Tracked |
| Plugin Manifest | `plugin.json` | 4.8 KB | Authored | Tracked |
| Ingest Core | `src/ingest.mjs` | 7.9 KB | Authored | Tracked |
| Test Suite | `test/openwiki.test.mjs` | 10.4 KB | Authored | Tracked |

- **Entry points:** `cli.mjs` (CLI command), `ui/card.js` (Web Component `<tr-openwiki-card>`).
- **Tracked but should not be:** None.

## 3. Runtime surface
### Routes / commands
| Route or command | Method | Who can call it | File:line | Notes |
|---|---|---|---|---|
| `status` | CLI | Operator / UI | `cli.mjs:16` | Hub state and ingestion readiness |
| `hubs` | CLI | Operator / UI | `cli.mjs:16` | Enumerate verified wiki hubs |
| `ingest` | CLI | Operator / UI | `cli.mjs:16` | Ingest cross-repo documentation |
| `bootstrap` | CLI | Operator / UI | `cli.mjs:16` | Bootstrap local wiki skeleton |

### Scheduled jobs and background processes
Ingestion cycles operate on operator demand.

### Environment variables
None required.

## 4. Data and state
| State | Location | Format | Writer | Personal data? | Deployed / synced? |
|---|---|---|---|---|---|
| OpenWiki Hubs | `openwiki/*.md` | Markdown | Ingest / Bootstrap | No | Git tracked |
| Brain Memory | `.agent/skills/total-recall/` | UCW / SSSS | Ingest | No | Project memory |

## 5. Integrations
| Service | Account / credential | Where the credential comes from | Used at |
|---|---|---|---|
| None | N/A | Local git repository paths | Filesystem ingestion |

## 6. Security and privacy
- **Authentication:** Local CLI and host-mediated execution.
- **Path Sanitization:** Rejects path traversal and refuses symlinks targeting outside directories.

## 7. Standing-rule conflicts
| Rule (source) | Conflict found | Evidence | Finding |
|---|---|---|---|
| `invariants-1933916a` (Zero mock state) | Hardcoded mock hubs array in constructor | `ui/card.js:16` | `A-001` |
| `invariants-4f742f48` (Bespoke design) | Raw terminal stdout text sink (`#card-out`) | `ui/card.js:48,340` | `A-002` |
| Design Tokens | 29 raw hex codes outside token declarations | `record.mjs` warning | `A-003` |
| Motion Invariant | Missing `prefers-reduced-motion` media queries | `ui/card.js:90` | `A-004` |

## 8. Quality baseline
- **Host and command:** Mac mini (`darwin-arm64`), `npm test`.
- **Result:** 13 tests pass, 0 fail.
- **Record Validator:** 16 passed, 0 failed, 5 warnings (`A-001` through `A-004`).

## 9. Debt and dead code
The `#card-out` element is used as an untyped text dump, and constructor hardcodes a fixed array of 5 hub files instead of querying live repository facts.

## 10. Deploy and operations
- Shipped as standard Total Recall plugin package via npm (`tr-plugin-openwiki`).
- Rebuilding card face has zero breaking impact on CLI commands.

## 11. Content and product fit
Card claims to be "Brain Dump Knowledge Graph" but renders hardcoded mock entries and a terminal dump instead of live knowledge hub trees and real-time ingestion status.

## 12. Findings register
| ID | Severity | Finding | Evidence | Impact | Recommendation | Disposition |
|---|---|---|---|---|---|---|
| A-001 | P0-critical | Hardcoded mock hubs array in constructor | `ui/card.js:16` | Violates no-mock-data rule | Fetch live hubs via `host.run('hubs')` | fix in this project |
| A-002 | P0-critical | Raw terminal output box dumping CLI stdout | `ui/card.js:340` | Unusable text dump | Replace with structured Hub Tree Inspector | fix in this project |
| A-003 | P1-high | 29 raw hex values outside token declarations | `record.mjs` | Inconsistent styling | Declare `--face-*` token block | fix in this project |
| A-004 | P1-high | Missing reduced motion accessibility rules | `record.mjs` | Accessibility failure | Implement `prefers-reduced-motion` | fix in this project |

## 13. Impact on the requested change
Resolving findings A-001 through A-004 delivers a completely bespoke, highly functional knowledge graph console.

## 14. Decisions
| Question | Recommended default | Answer |
|---|---|---|
| What structured data should the card display? | Live verified documentation hubs, file sizes, line counts, and ingest triggers | Adopted |
| How should ingestion be handled? | Interactive trigger with target path input and dry-run switch | Adopted |

## Completion checklist
- [x] Sections 1–14 filled
- [x] Baseline tests run before any change (13/13 pass)
- [x] Every finding has a severity and disposition
- [x] `Audit Status` set to Complete on audited commit `650ffcb1daaf348398148caa81547500a4d22d0c`

## OW-H01 Native wiki atlas and portable blocks

The installed 0.1.10 manifest declares 16 CLI operations, a legacy card and a panel that expects raw command output or a direct dashboard fetch. The candidate frame supplies parsed JSON over its authenticated bridge and disables direct fetch. The panel's `save-token` event cannot use the single-key credential bridge with two declared credentials. Its fallback to memory results changes the source of the readout. The card and panel have no separate application consumer.

Workspace `hubs`, `search`, `graph` and recorded `status` read owner data without generation or provider calls. The CLI declares JSON ingestion but its implementation emits human text even under `--json`. Token status treats ambient environment values as saved credentials, and the token setter accepts arbitrary names and command-line values. Mesh search, graph and generation interpolate dynamic arguments into a remote shell string. Remote generation also drops the dry-run flag.

The owner baseline is `9d95c0f` on the Mini. Reviewed installed CLI metadata, candidate owner UI contract and current primary references. [OpenWiki upstream](https://github.com/langchain-ai/openwiki), [SSSS specification](https://github.com/gregiteen/ssss/blob/main/docs/ssss-spec.md), [DESIGN.md](https://github.com/google-labs-code/design.md).

The candidate browser reached the atlas and revealed a discrepancy in the version sources. The watcher uses a hardcoded 0.7.2 when its state is missing. The owner build receipt identifies the shipped generator as 0.7.3. The user needs the actual bundled version and the last saved observation as separate fields.

A browser smoke test also reached the searchbox but did not render a result after submission inside the script-only frame. The search control must call the bridge directly.

## OW-H02 Schedule and exclude block coverage

Audited at `2b6fd86` on the Mini, 2026-12-03. `node <plugin skill>/scripts/record.mjs . --home --json` returns 18 passed, 1 failed, 1 warning and exit 1. The failure is `Operation coverage: schedule, exclude`. The manifest declares 15 operations and `ui/chunks/` holds 13 page blocks. Commit `96aadff` (0.4.0) added `exclude` and `f2eec53` added `schedule`; neither commit added a block, so the OW-H01 rule of one page block per owner operation lapsed. No owner test compares the manifest with the blocks, which is why the suite stayed green.

Real output read through the installed CLI:

- `total-recall openwiki schedule --json` returns `ok`, `task`, `schedule`, `placement`, `node`, `agent`, `model` and `ready`, plus `runnerError` when no model resolves (`cli.mjs` `scheduleCommand`).
- `total-recall openwiki exclude --json` returns `ok`, `changed` and `exclude`, an array of absolute repository paths (`cli.mjs` `excludeCommand`).

The `exclude` array carries local repository paths. They stay out of block metadata; the block binds the scalar `ok` and `changed` fields only.

| ID | Severity | Finding | Evidence | Disposition |
|---|---|---|---|---|
| A-005 | P1-high | `schedule` and `exclude` have no SSSS page block | `record.mjs --home` Operation coverage failure | fix in this project |
| A-006 | P2-medium | No owner test fails when a declared operation lacks a page block | `test/` holds no block coverage test | fix in this project |
