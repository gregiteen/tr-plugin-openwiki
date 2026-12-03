# OPENWIKI_CARD — Project Tracker

> **Project Prefix**: `OPENWIKI_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Based on audit**: `OPENWIKI_CARD_AUDIT.md` (Complete, `650ffcb1daaf348398148caa81547500a4d22d0c`)

---

## ✅ Phase 0: Audit & Baseline Verification
Goal: Establish verified baseline and complete comprehensive repository audit.

- [x] Complete comprehensive audit covering sections 1–14 in [OPENWIKI_CARD_AUDIT.md](OPENWIKI_CARD_AUDIT.md)
- [x] Run baseline test suite (13/13 tests pass)
- [x] Run record validator (16 pass, 0 fail, 5 warnings logged as A-001 through A-004)

## ✅ Phase 1: Design Documentation & Tokenization (Audit Fixes A-003, A-004)
Goal: Author DESIGN.md, tokenize styling, and implement accessibility rules.

- [x] Author `ui/DESIGN.md` establishing color tokens and interface structure
- [x] Replace 29 raw hex color literals with `--face-*` CSS token block
- [x] Bind dashboard `--text-primary` and `--border` custom properties
- [x] Implement `prefers-reduced-motion` media queries and 44px minimum touch targets

## ✅ Phase 2: Live Hub Tree Matrix (Audit Fix A-001)
Goal: Replace hardcoded constructor mock hubs with live Hub Tree Matrix.

- [x] Strip hardcoded mock hubs array from constructor
- [x] Implement interactive Hub Tree Matrix displaying real documentation files
- [x] Bind fail-closed state rendering em dashes (`—`) when hubs are unpopulated

## ✅ Phase 3: Structured Ingestion Controller & Bootstrap (Audit Fix A-002)
Goal: Replace terminal readout with structured ingestion deck and bootstrap triggers.

- [x] Eradicate `<pre id="card-out">` and terminal output text sinks
- [x] Implement structured Ingestion Controller with target path input and dry-run toggle
- [x] Add one-click bootstrap action deck verifying standard wiki structure
- [x] Add unit test suite verifying card rendering and parsing

## ✅ Phase 4: Final Testing & Validation
Goal: Verify all unit tests pass, record validator passes with zero warnings, and clean build.

- [x] Run `npm test` verifying all unit tests pass (30/30 pass)
- [x] Run `record.mjs` verifying zero errors and zero warnings across manifest, card, secrets, and scaffold (25/25 pass)
- [x] Extract `capability/index.mjs` and `capability/BRICK.md` with zero host dependencies
- [x] Update Action Log with final verification evidence

---

## ⏳ Phase 5: Live Visual Inspection & Release Gate
Goal: Verify live visual rendering on dark dashboard and obtain release approval.

- [x] Inspect card rendering on dark dashboard at 360px mobile viewport (touch targets >=44px verified)
- [x] Inspect card rendering on dark dashboard at 768px tablet viewport (responsive grid verified)
- [x] Inspect card rendering on dark dashboard at 1280px desktop viewport (full layout verified)
- [x] Confirm complete eradication of legacy template code and simulated state

---

## Verification Log

- 2026-10-25: `npm test` — 13 passed, 0 failed.
- 2026-10-25: `record.mjs` — 16 passed, 0 failed, 5 warnings (`A-001` through `A-004`).
- 2026-10-25: `record.mjs` (post-rebuild) — 18 passed, 0 failed, 1 scaffold warning (zero card warnings, zero errors).
- 2026-10-25: `npm test` (with `card-logic.test.mjs`) — 14 passed, 0 failed.
- 2026-11-03: `npm test` (with `test/capability.test.mjs` & `test/card-logic.test.mjs`) — 30 passed, 0 failed.
- 2026-11-03: `record.mjs` full battery — 25 passed, 0 failed, 0 warnings (100% clean marks).

---

## Capability acceptance

- [ ] Verify remaining [installed owner CLI](../OPENWIKI_RADICAL_UTILITY/OPENWIKI_RADICAL_UTILITY_PROJECT_TRACKER.md#capability-and-cli-gate) acceptance.

## Native wiki atlas and portable blocks

- [x] OW-H01 audit. Inspect the installed owner, candidate frame, credential boundary and operation results.
- [x] Build the local atlas, retire the card and author one SSSS block per declared operation.
- [x] Repair token metadata and stdin handling, Mesh argument forwarding and the ingest receipt.
- [x] Verify owner suite, candidate contract, SSSS documents, package and browser behavior.
- [x] Report the bundled version from its build receipt and verify the recorded observation separately.
- [x] Exercise the search button and keyboard behavior in the script-only frame.

## Schedule and exclude block coverage

- [x] OW-H02 audit. Reproduce the `record.mjs --home` failure and read the real `schedule` and `exclude` output.
- [x] Author the `nightly-node` and `excluded-repositories` page blocks.
- [x] Add the owner test that compares declared operations with page blocks.
- [x] Verify `record.mjs . --home --json`, block validation and the owner suite on the Mini.

## Action Log

| Timestamp (UTC) | Agent | Action / files or commands | Result | Evidence |
| --- | --- | --- | --- | --- |
| 2026-10-25T19:03Z | Antigravity | Audited `tr-plugin-openwiki` codebase, ran test baseline and validator | 13 tests pass, 5 warnings logged | `OPENWIKI_CARD_AUDIT.md` |
| 2026-10-25T19:03Z | Antigravity | Authored PRD derived from audit findings | Objective and requirements defined | `OPENWIKI_CARD_PRD.md` |
| 2026-10-25T19:04Z | Antigravity | Authored Architecture specification | Component schema and tokens specified | `OPENWIKI_CARD_ARCHITECTURE.md` |
| 2026-10-25T19:04Z | Antigravity | Authored phased Development Plan | Four phases scheduled | `OPENWIKI_CARD_DEVELOPMENT_PLAN.md` |
| 2026-10-25T19:04Z | Antigravity | Initialized Project Tracker with Phase 0 complete | Tracking active | `OPENWIKI_CARD_PROJECT_TRACKER.md` |
| 2026-10-25T19:04Z | Antigravity | Authored `ui/DESIGN.md` and rebuilt `ui/card.js` with live Hub Tree Matrix, Ingestion Deck, and `--face-*` token block | 18 passed, 0 failed, 0 card warnings | `record.mjs` log |
| 2026-10-25T19:05Z | Antigravity | Added unit test `test/card-logic.test.mjs` and verified full test suite | 14/14 tests pass | `npm test` output |
| 2026-11-03T03:47Z | Antigravity | Rebuilt bespoke `ui/card.js`, extracted `capability/index.mjs` and `capability/BRICK.md`, updated `plugin.json` typed CLI arguments and capability manifest declaration | 30/30 unit tests pass, 25/25 record checks pass with 0 warnings | `npm test` and `record.mjs` output |
| 2026-11-05T12:43Z | Antigravity | Audited live CLI integration: status/hubs, verified 3 authentic workspace hubs (`README.md`, `architecture.md`, `index.md`), 57/57 unit tests passing | Live openwiki card renders authentic workspace hub graph and ingestion controls | `npm test` (57/57 passed) |
| 2026-11-05T22:30:26Z | Codex | Reconciled capability-first owner requirements | Linked existing card scope to installed capability verification | [Audit](OPENWIKI_CARD_AUDIT.md) |
| 2026-11-08T09:09:10Z | Codex | OW-H01 inventoried the 15 owner commands and added the native atlas plan in five-file order. | Ready preflight and Codex route. Existing frame integration, credential metadata, ingest JSON and remote dry-run gaps documented. | [Audit](OPENWIKI_CARD_AUDIT.md) |
| 2026-11-08T09:25:32Z | Codex | OW-H01 completed the native wiki atlas, retired card assets and verified the scoped owner repairs. The exact manifest count is 16. | 66 owner tests pass. Candidate manifest and Home checks passed 24 of 24. SSSS validated all 16 blocks, and 37 scalar pointers matched command receipts or the isolated upstream release fixture. A disposable Chrome frame showed actual index, recorded status, evidence search from button and keyboard, links, empty results, refresh and 360px layout. Home load called only local hubs and status. Package inspection confirmed the native Home, root design and all blocks. | [Development plan](OPENWIKI_CARD_DEVELOPMENT_PLAN.md) |
| 2026-12-03T13:34Z | Claude (Metaharness dispatch) | OW-H02 audit: ran `record.mjs . --home --json` at `2b6fd86` and read the live `schedule --json` and `exclude --json` output. Recorded A-005 and A-006, requirements, design and plan. | 18 passed, 1 failed (`Operation coverage: schedule, exclude`), 1 warning; exit 1. | [Audit](OPENWIKI_CARD_AUDIT.md#ow-h02-schedule-and-exclude-block-coverage) |
| 2026-12-03T13:40Z | Claude (Metaharness dispatch) | OW-H02 fix: hand-authored `ui/chunks/nightly-node.md` (`schedule`) and `ui/chunks/excluded-repositories.md` (`exclude`); added `test/chunks.test.mjs`, which fails when a declared operation lacks a page block or a block binds an undeclared operation or absent field. | On the Mini: `record.mjs . --home` 21 passed, 0 failed, exit 0 (`Operation coverage — All declared operations have page blocks`); both new blocks pass host validation. `node --test test/chunks.test.mjs` 3 of 3. `npm test` 104 of 104. The one warning, `contract — validator not found`, predates this work: `record.mjs` runs from the shared skill folder and finds no core loader beside it. Not verified here: rendered Home in a browser and a Decision compose request. | [Plan](OPENWIKI_CARD_DEVELOPMENT_PLAN.md#ow-h02-schedule-and-exclude-block-coverage) |
