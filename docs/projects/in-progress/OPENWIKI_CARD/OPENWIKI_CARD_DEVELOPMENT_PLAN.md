# OPENWIKI_CARD — Development Plan

> **Project Prefix**: `OPENWIKI_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Based on audit**: `OPENWIKI_CARD_AUDIT.md` (Complete, `650ffcb1daaf348398148caa81547500a4d22d0c`)

---

First close the [owner CLI gate](../OPENWIKI_RADICAL_UTILITY/OPENWIKI_RADICAL_UTILITY_PROJECT_TRACKER.md#capability-and-cli-gate). Then verify the existing card's corresponding operations in the host, including an unavailable or stale wiki and a real ingest receipt.

## 1. Plan Overview
This plan implements the complete architectural overhaul of `tr-openwiki-card`, resolving findings A-001 through A-004 across four phases.

## 2. Phased Execution

### Phase 1: Design Documentation & Tokenization (Audit Fixes A-003, A-004)
- Author `ui/DESIGN.md` establishing domain tokens, brand palette, and layout principles.
- Declare the `--face-*` custom property block in `ui/card.js`, eliminating 29 raw hex literals.
- Bind dashboard custom properties (`--text-primary`, `--border`, `--card-accent`, `--tone-ok`, `--tone-danger`, `--tone-warn`).
- Implement `prefers-reduced-motion` media queries and 44px minimum touch targets.

### Phase 2: Live Hub Tree Matrix (Audit Fix A-001)
- Strip hardcoded mock hubs array from constructor completely.
- Build the bespoke Hub Tree Matrix rendering live verified documentation hubs.
- Render fail-closed `—` characters when hubs are unpopulated.

### Phase 3: Structured Ingestion Controller & Bootstrap (Audit Fix A-002)
- Eradicate `<pre id="card-out">` and terminal output text sinks.
- Build the structured Ingestion Controller displaying target path input and execution receipts.
- Implement one-click bootstrap trigger ensuring standard pages exist without overwriting authored work.

### Phase 4: Final Testing & Validation
- Add unit test suite verifying custom element definition, template elimination, and hub matrix rendering.
- Run `npm test` verifying all 13+ unit tests pass.
- Run `record.mjs` verifying zero errors and zero card warnings.
- Update Project Tracker Action Log with verification evidence.
