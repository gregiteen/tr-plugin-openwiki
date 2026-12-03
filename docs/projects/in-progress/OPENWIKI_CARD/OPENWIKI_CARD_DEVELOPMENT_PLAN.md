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

## OW-H01 Native wiki atlas and portable blocks

1. Record owner operation inventory, safe output pointers and external reference review before code.
2. Replace the card and broken panel with the local atlas. Keep Auth session verification and owner Settings credentials. Author root design and 16 independent blocks by hand.
3. Correct token metadata and stdin boundaries, Mesh argument forwarding, and the ingest JSON receipt. Cover the regressions in owner tests.
4. Validate the package, owner tests, candidate manifest and Home and every SSSS document on the Mini. Verify data pointers against real JSON from local reads, disposable previews or existing owner test fixtures. Run an isolated browser bridge check with actual wiki files and read-only owner commands.
5. Read the actual build version in status and remove the watcher's stale default. Verify a missing watcher file, an observed version and the distinct UI labels.
6. Exercise both search interactions under the candidate frame and retain its existing sandbox policy.

## OW-H02 Schedule and exclude block coverage

1. Record the finding, requirements and design in the five documents before source changes.
2. Author `ui/chunks/nightly-node.md` and `ui/chunks/excluded-repositories.md` by hand, with pointers verified against the real `schedule --json` and `exclude --json` output.
3. Add `test/chunks.test.mjs` so a future operation without a page block fails the owner suite.
4. Verify on the Mini: `record.mjs . --home --json` with zero failures, each new block through `total-recall plugin chunks validate`, and `npm test`.
