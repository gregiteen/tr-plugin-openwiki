# OpenWiki Reliability, Quality & Parity — Project Tracker

**Project**: `OPENWIKI_RELIABILITY_AND_PARITY`  
**Status**: `completed`

| ID | Task | Status | Notes |
| --- | --- | --- | --- |
| ORP-01 | Evidence-based audit & 5-file Kanban docs | `done` | Completed 2026-11-13 |
| ORP-02 | `generate.mjs` & `cli.mjs` parity, timeout, redaction, dry-run output | `done` | Shared `buildGeneratorInvocation` & `redact` |
| ORP-03 | `upstream-watcher.mjs` 402 credit-refusal stop guard | `done` | Defers remaining repos on 402 |
| ORP-04 | `mesh-vaults.mjs` & `search.mjs` nested discovery consistency | `done` | `nested: true` default and `--all-vaults` propagation |
| ORP-05 | `graph.mjs` & `lint.mjs` code-block stripping, same-repo resolution, remote `--node` lint | `done` | Shared `src/markdown-links.mjs` |
| ORP-06 | `ui/panel.js` link health (`lint`) & orphan visibility | `done` | Added `#lint` health audit & orphan list |
| ORP-07 | Unit tests & full verification (`npm test`) | `done` | 100/100 tests passing |

## Action Log
- **2026-11-13T23:34-07:00** | Agent | Created audit, PRD, architecture, development plan, and tracker. Baseline `npm test`: 95/95 passing.
- **2026-11-13T23:36-07:00** | Agent | Implemented ORP-02..ORP-07 across `src/refresh.mjs`, `src/generate.mjs`, `src/upstream-watcher.mjs`, `src/mesh-vaults.mjs`, `src/search.mjs`, `src/markdown-links.mjs`, `src/graph.mjs`, `src/lint.mjs`, `ui/panel.js`, and `cli.mjs`. Verified `npm test` (100/100 pass) and CLI smoke checks (`lint --json`, `generate --dry-run`).

### 2026-11-30 refresh token limit

- [x] Verify the current incremental job lacked a per-job token limit.
- [ ] Verify the request budget in the owner suite and installation.
- [ ] Verify live collection for the Total Recall wiki retry.

- [x] Verified the incremental update request includes a 3 million token budget and installed the tested owner on the Mini.
- [x] Collected the live retry's cancelled result after it consumed about 3.13 million tokens. The job produced no accepted refresh.
- [ ] Verify a later bounded incremental run is accepted and the wiki is current.

- `2026-11-30T18:42:46Z` | Codex | Full owner gate passed. The Mini stores the capped update code and the cancelled job's failure receipt. The last accepted wiki remains active.

- 2026-12-01T21:02:11Z — Codex verified the owner dependency update to SSSS 0.14.8. The configured gate commands passed on the Mac mini. Project scaffold repair separately reported a current 0.14.8 receipt.
