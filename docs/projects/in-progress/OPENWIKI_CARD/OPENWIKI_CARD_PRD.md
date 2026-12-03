# OPENWIKI_CARD — PRD

> **Project Prefix**: `OPENWIKI_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Based on audit**: `OPENWIKI_CARD_AUDIT.md` (Complete, `650ffcb1daaf348398148caa81547500a4d22d0c`)

---

Accept hub search, bootstrap and ingestion controls after the same operations pass the installed CLI gate in [Radical Utility](../OPENWIKI_RADICAL_UTILITY/OPENWIKI_RADICAL_UTILITY_PROJECT_TRACKER.md#capability-and-cli-gate). Preserve the existing card scope and show honest missing, stale and partial observations.

## 1. Product Objective
Rebuild `tr-openwiki-card` into a purpose-built Knowledge Graph & Ingestion console. Eliminate template artifacts including hardcoded mock hubs in constructor, terminal readout boxes (`#card-out`), unreferenced dashboard tokens, and raw CSS hex values identified in Audit findings A-001 through A-004.

## 2. Target Operator Experience
The developer or autonomous agent operator needs an interactive console for knowledge documentation:
- What documentation hubs exist in the repository (`openwiki/*.md`)?
- What are their line counts, sizes, and last modified dates?
- Can documentation from other repositories be ingested directly into project memory?
- Can the wiki skeleton be bootstrapped with verified structural checks?

## 3. Functional Requirements
### FR-1: Live Hub Tree Matrix
- Eliminate hardcoded constructor mock hubs.
- Query real repository hubs via `host.run('hubs', ['--json'])` or `host.run('status', ['--json'])`.
- Render verified hub title, path, file size in bytes, and line count.

### FR-2: Structured Ingest Controller
- Replace raw `<pre id="card-out">` text dumps with a structured Ingestion Controller.
- Provide source path input, dry-run toggle switch, and execution trigger.
- Display structured ingestion results (pages scanned, facts created, errors).

### FR-3: Bootstrap Action Deck
- Provide one-click bootstrap trigger ensuring standard pages exist (`README.md`, `architecture.md`, `memory.md`, `secrets.md`, `software-factory.md`).
- Display live verification indicators without overwriting authored content.

## 4. Design & Compliance Constraints
- **Zero Templates:** Every control is custom-crafted specifically for documentation management.
- **Tokens Only:** Author `ui/DESIGN.md` declaring the `--face-*` custom property block, binding `--text-primary` and `--border`.
- **Ergonomics & Motion:** Minimum 44px touch targets on interactive buttons and complete `prefers-reduced-motion` compliance.
- **Copy Integrity:** Ensure zero sentences end with prepositions across all copy.

## OW-H01 Native wiki atlas and portable blocks

- Browse discovered workspace wiki files, search passages with title, source and line provenance, and inspect actual documentation link topology.
- Display recorded upstream state with explicit missing and unavailable states. Refresh workspace reads on request. Opening the atlas must make only local read calls.
- Retire the legacy card and panel paths. Publish one independent SSSS page block for every owner CLI operation and use only verified safe output pointers.
- Keep credential entry in Auth Settings and terminal writes on stdin. Preserve preview guarantees and literal arguments across Mesh delegation.
- Offer a structured ingest receipt for preview and execution while preserving human-readable terminal output.
- Report the generator version from the shipped build receipt and separately identify the last recorded upstream observation.
- Trigger workspace search through both the button and Enter key in the script-only host frame.

## OW-H02 Schedule and exclude block coverage

- Publish a page block for `schedule` that explains choosing, reading and stopping the nightly refresh node, bound to the verified `node`, `schedule`, `ready`, `agent` and `model` fields.
- Publish a page block for `exclude` that explains listing, adding and removing repositories the refresh and `generate` never touch, bound to `ok` and `changed`. Repository paths stay out of block metadata.
- `record.mjs . --home --json` reports zero failures.
- The owner suite fails when a declared operation has no page block or a block names an operation the manifest lacks.
