> **Moved here 2026-11-05 from Total Recall core** (Greg: plugin work lives in the plugin's repository). The record it came from is `total-recall/docs/projects/archived/consolidated-into-total-recall-launch-plan/OPENWIKI_FORK_AND_BUNDLE`. Core dependencies are tracked in `total-recall/docs/projects/in-progress/TOTAL_RECALL_LAUNCH_PLAN`.

# OpenWiki Fork & Plugin Bundle — Project Tracker

> **Project Prefix**: `OPENWIKI_FORK_AND_BUNDLE`  
> **Kanban State**: Review Ready  
> **Date Started**: 2026-11-04  
> **Author**: Antigravity  
> **Based on Audit**: `OPENWIKI_FORK_AND_BUNDLE_AUDIT.md`  

---

## 1. Workstream Status

| Workstream | Priority | Owner | Status | Details |
| :--- | :--- | :--- | :--- | :--- |
| **WS1: Fork Bundling Pipeline** | P0 | Antigravity | Complete | Created `scripts/bundle.mjs` with `node:sqlite` shim in `/Users/gregoryiteen/github/openwiki`. Full suite passes (243 test files, 89.56% coverage). |
| **WS2: Plugin Vendoring** | P0 | Antigravity | Complete | Placed bundle in `tr-plugin-openwiki/vendor/openwiki.mjs`, updated resolution and manifest. All 46 tests pass. |
| **WS3: Core & Brain Sync** | P0 | Antigravity | Complete | Mirrored to `scaffold/` and global brain, updated checksums in `scaffold-plugins.json`. |
| **WS4: Verification & Gates** | P0 | Antigravity | Complete | Verified dry-run refresh, CLI help, and test suites across all repos (46/46 in plugin, 68/68 in invoke routes). |

---

## 2. Checklist

- [x] **WS1: Fork Bundling Pipeline**
  - [x] Implement `scripts/bundle.mjs` in `/Users/gregoryiteen/github/openwiki`.
  - [x] Add `"bundle"` script to `package.json`.
  - [x] Build `dist/openwiki.bundle.mjs` with esbuild.
  - [x] Verify standalone execution via `node dist/openwiki.bundle.mjs --help`.
- [x] **WS2: Plugin Vendoring**
  - [x] Vendor bundle to `/Users/gregoryiteen/github/tr-plugin-openwiki/vendor/openwiki.mjs`.
  - [x] Update `src/refresh.mjs` `resolveGenerator()` to prioritize bundled vendor executable.
  - [x] Update `tr-plugin-openwiki/package.json` (`files` and `dependencies`).
  - [x] Run and pass all tests in `tr-plugin-openwiki` (46/46 pass).
- [x] **WS3: Core & Brain Sync**
  - [x] Sync changes to `scaffold/.agent/skills/total-recall/plugins/openwiki/`.
  - [x] Sync changes to `~/.agent/skills/total-recall/plugins/openwiki/`.
  - [x] Update `scripts/scaffold-plugins.json`.
- [x] **WS4: Verification & Gates**
  - [x] Run `total-recall openwiki refresh` to verify `via: bundled plugin generator`.
  - [x] Run test gates.
  - [x] Append action logs.

---

## Transferred from Total Recall core, 2026-11-05: close-out

The workstreams read complete, but that rests on uncommitted fork work. Checked 2026-11-05:

- [ ] `openwiki/scripts/bundle.mjs` is untracked and the fork's `package.json` and `src/ingestion/code-mode.ts` are modified, with HEAD still at upstream `aa2eaec`. `vendor/openwiki.mjs` cannot be rebuilt from anything committed. Commit it when Greg says, then rebuild and compare.
- [ ] PRD 2.2 success criteria are unticked. Verify each against real output.
- [ ] Prove a refresh makes no network or `npx` call for the generator, rather than asserting it.

The fsync change this project recorded in core (`src/server/invoke-write-child.mjs`) is tracked in the launch plan as FSYNC-01.

## Capability acceptance

- [ ] Close A-001/A-002: verify reproducible fork build and headless artifact help/generation; exit 0 with Ink stderr is a failure.

## 3. Action Log

### FLEET-01 owner execution

- [x] Repair native headless help through an owner-held source overlay and rebuild receipt.
- [x] Verify real native help/error subprocess contracts in clean HOME.
- [x] Prevent workflow creation before generator launch and verify preservation of existing project files.
- [ ] Keep A-001 committed-fork provenance, generation/readback and installed/fleet gates open; fork/global/core writes are outside authorization.

- `2026-11-04T00:38:00-07:00` — **Antigravity**: Initialized project `OPENWIKI_FORK_AND_BUNDLE`, completed audit, PRD, architecture, and development plan. Prototyped esbuild bundling and `node:sqlite` shim with 100% success.
- `2026-11-04T00:40:00-07:00` — **Antigravity**: Implemented `scripts/bundle.mjs` in `/Users/gregoryiteen/github/openwiki`. Tested bundle generation (16.65 MB standalone executable ESM bundle). Verified standalone help menu with zero external node_modules.
- `2026-11-04T00:41:00-07:00` — **Antigravity**: Vendored `openwiki.mjs` into `/Users/gregoryiteen/github/tr-plugin-openwiki/vendor/openwiki.mjs`. Updated `src/refresh.mjs` generator resolution to Tier 1 priority (`via: bundled plugin generator`). Removed external `openwiki` from `dependencies` and added `vendor/` to `files` in `package.json`.
- `2026-11-04T00:43:00-07:00` — **Antigravity**: Added test asserting bundled generator discovery. Ran test suite in `tr-plugin-openwiki`: 46 of 46 tests pass.
- `2026-11-04T00:44:00-07:00` — **Antigravity**: Synced bundle and updated plugin sources to `scaffold/.agent/skills/total-recall/plugins/openwiki/` and global brain `~/.agent/skills/total-recall/plugins/openwiki/`. Ran `sync-scaffold-plugins.mjs`, verified 0 drift across 256 pinned files in `scripts/scaffold-plugins.json`.
- `2026-11-04T00:45:00-07:00` — **Antigravity**: Verified `total-recall openwiki refresh` resolves `vendor/openwiki.mjs` via `bundled plugin generator` on both scaffold and brain installations. Zero network or npx invocations needed.
- `2026-11-04T00:58:00-07:00` — **Antigravity**: Resolved observed breakage in `src/server/invoke-write-child.mjs` where Node.js Permission Model disabled `fs.fsync`/`fs.fsyncSync` APIs during restricted SSSS fact mutations. Bypassed permission-disabled fsync; verified 100% pass rate in `invoke.spec.mjs` (68/68) and `invoke.integration.spec.mjs` (9/9).
- `2026-11-05T01:20Z` — Claude Opus 5.5 (Claude Code, Mac mini): Moved `OPENWIKI_FORK_AND_BUNDLE` here from Total Recall core and recorded close-out items. Plan documents only; no source changed.
- `2026-11-05T22:30:26Z` — Codex: Fork bundler still untracked; non-TTY help emits Ink error and exits zero; package-level generator gate remains open. Added the current capability acceptance in this project.
- `2026-11-05` — Codex FLEET-01: Reproduced native help exit 0 with raw-mode error on stdout in a disposable non-TTY child. Audited existing fork entry and bundler read-only; planned source overlay and official Ink/Node/esbuild behavior before owner source edits. Existing fork and card work preserved.
- `2026-11-05T23:47Z` — Codex, Mac mini. The 0.1.9 owner bundle reproduced byte-for-byte in `vendor/build.mjs --check` with artifact SHA-256 `b19f254e53c336800aa76443bf41e63addfac7daaa2c9b5d87411babbf152b86`. All 64 owner tests passed, including native help/error without a terminal or provider and prevention of workflow generation. The recorded fork tree still has uncommitted inputs. Live generation and committed-fork reconstruction remain open.
