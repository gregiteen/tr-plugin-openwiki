# OPENWIKI_UPSTREAM_WATCHER — Audit

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02
> **Audit Status**: Complete
> **Audited commit**: `6fefe14`

---

## 1. Scope and Method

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
