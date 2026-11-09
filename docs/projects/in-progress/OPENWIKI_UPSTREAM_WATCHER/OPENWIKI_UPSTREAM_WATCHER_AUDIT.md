# OPENWIKI_UPSTREAM_WATCHER — Audit

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02
> **Audit Status**: Complete
> **Audited commit**: 56ad946 (plus working-tree changes; historical baseline 6fefe14)

---

## 1. Scope and Method

**November 5 capability check.** Compared `plugin.json`, `cli.mjs:440–492`, `src/upstream-watcher.mjs:209–255` and the watcher tests with the documented workflow.

**Runtime surface:** `watch` (scheduled every four hours) can update state, send an operator announcement, and optionally propagate. `propagate` operates on selected registered repos. Check-only still observes and persists upstream state; dry-run/selected-node proofs must be explicit.

**Data and state:** Watcher version and announcement receipts are file-backed. Updating a release observation is separate from sending an alert and verifying wiki generation.

**Integrations / security and privacy:** The watcher reads npm package metadata and [GitHub latest release](https://docs.github.com/en/rest/releases/releases#get-the-latest-release), checked November 5. Alerts dispatch through the owning plugin. Retain destination and permission controls and redact any provider credentials.

**Quality baseline:** Isolated `node --test test/upstream-watcher.test.mjs` passed 6/6 using injected transports/dispatcher and disposable state. No alert was sent or fleet propagation run.

**Standing-rule conflicts / debt and dead code:** `announceNewVersion` ignores dispatcher throws and child exit status and saves a success receipt anyway. The CLI exit follows only the upstream probe; failed announcement/propagation can be reported under `ok: true`.

**Deploy and operations / content and product fit:** Record selected scheduler node, allowed destinations, bounded status and actual receipts. The card must distinguish an observed release from a delivered notification or completed propagation.

**Findings register:**

| ID | Priority | Evidence and disposition |
| --- | --- | --- |
| A-001 | P1 | `src/upstream-watcher.mjs:223–253`: close false success for failed alerts before updating receipts. |
| A-002 | P1 | `cli.mjs:441–491`: surface partial or failed propagation in JSON and exit status. |

**Impact on the requested change / decisions:** Keep the watcher and card. Complete owner CLI and receipt verification on a permitted scratch node/target; do not infer a live send from the test fixture.

- **Request being audited:** Watch the open-source repository of OpenWiki (`langchain-ai/openwiki`), announce new upstream releases via operator alerts, and propagate documentation generation updates across all registered user repositories.
- **Repositories and paths in scope:**
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/src/` (`upstream-watcher.mjs`, `refresh.mjs`, `bootstrap.mjs`, `ingest.mjs`)
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/capability/` (`index.mjs`, `BRICK.md`)
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/ui/` (`card.js`, `DESIGN.md`)
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/cli.mjs`
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/plugin.json`
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/test/`
- **Out of scope:** Modifying external repositories or pushing commits to remote git endpoints without operator instruction.
- **Audit method:** Upstream API inspection, static code analysis, CLI contract evaluation, and test suite execution.

---

## 2. Inventory and Current Baseline

### FLEET-01 owner implementation audit — 2026-11-05

The alert owner emits an array of per-channel receipts; `accepted` means submission accepted, while `failed`, `stub`, `suppressed`, `duplicate` and `dry-run` do not prove a new accepted submission. The watcher ignores both dispatcher throws and child status, then records `announced: true`. `watchCommand` aggregates only upstream status. `propagateUpdates` additionally counts `partial` as updated and advances `currentRecordedVersion` even after failures. Repair these owner paths and exercise their real CLI JSON/exit contract with injected test transports and disposable state, without actual alerts or provider calls. Keep selected-node execution and provider output/readback open.

| Component | Path | Status | Finding |
|---|---|---|---|
| Refresh Subsystem | `src/refresh.mjs` | Functional | Hardcodes legacy version `openwiki@0.7.2` |
| Upstream Watcher | `src/upstream-watcher.mjs` | Absent | Upstream release monitoring does not exist |
| CLI Router | `cli.mjs` | Functional | Lacks `watch` and `propagate` subcommands |
| Manifest Definition | `plugin.json` | Valid | Lacks background task and new subcommands |
| Standalone Capability | `capability/index.mjs` | Valid | Needs version comparison and propagation primitives |
| Component Card Face | `ui/card.js` | Compliant | Displays hubs but lacks upstream release indicator |

---

## 3. Findings

### F-001: Pinned Legacy Generator Version
`src/refresh.mjs` currently resolves network execution using `openwiki@0.7.2`. Upstream release `v0.7.3` published on November 2, 2026 delivers critical streaming fixes and recursion limit safeguards. The generator resolution must dynamically track and adopt the verified latest upstream release.

### F-002: Missing Upstream Watcher and Alert Dispatcher
The plugin does not query either the GitHub API or the npm registry for new releases. Upstream changes remain silent until an operator inspects the external repository manually.

### F-003: Lacking Propagation Workflow Across Registered User Repositories
The current refresh mechanism evaluates staleness against source code commit history, but does not trigger automatic fleet documentation regeneration when the underlying generator engine updates.

### F-004: Missing Manifest Background Task
The plugin manifest does not declare a scheduled background task for periodic upstream release surveillance. Total Recall daemon task execution requires a formal entry in `plugin.json`.

## AUTO-REFRESH-01 — Auto-refresh succeeds and runs on every node (2026-11-09)

F16: auto-refresh failed on the Mac mini (2026-11-09 19:03, exit 1, alert sent); total-recall's wiki was last generated 2026-11-05 with 29 commits since; cloud and MacBook have no run or slot. The failure tail shows only three skipped personal brains, not the cause.
