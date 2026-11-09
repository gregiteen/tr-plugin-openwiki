# OPENWIKI_UPSTREAM_WATCHER — Architecture Specification

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02

---

Upstream release observation, alert-owner receipt and per-project propagation receipt are separate inputs to the CLI status. Persist a sent record only after the alert owner reports success; propagate partial failure through the host without discarding individual project outcomes.

## 1. System Overview

FLEET-01 adds checked alert-owner subprocess results and explicit accepted-channel validation before persisting announcement state. Watch orchestration aggregates every requested outcome into `ok`; the CLI maps that to `process.exitCode`. Propagation retains per-project failures, awaits refresh results and advances successful version/time only on a complete outcome. Tests inject boundaries and run the executable CLI in disposable state; injected receipts are never evidence of live delivery.

The Upstream Watcher establishes an autonomous synchronization pipeline between the upstream open-source OpenWiki package (`langchain-ai/openwiki`) and local registered projects.

```
+--------------------------------------------------------------------+
| Upstream Sources: npm Registry & GitHub API                        |
+--------------------------------------------------------------------+
                               | (HTTP GET / JSON)
                               v
+--------------------------------------------------------------------+
| src/upstream-watcher.mjs: fetchUpstreamRelease & checkStatus       |
+--------------------------------------------------------------------+
                               |
              +----------------+----------------+
              |                                 |
              v                                 v
+-----------------------------+   +----------------------------------+
| Operator Alerts Dispatcher  |   | Persistent State:                |
| total-recall alerts send    |   | openwiki-upstream.json           |
+-----------------------------+   +----------------------------------+
                                                |
                                                v
+--------------------------------------------------------------------+
| Fleet Propagation Coordinator (src/upstream-watcher.mjs)           |
+--------------------------------------------------------------------+
                               |
         +---------------------+---------------------+
         |                                           |
         v                                           v
+---------------------------------+   +------------------------------+
| Generator Ingestion & Refresh   |   | Knowledge Graph Ingestion    |
| (openwiki refresh --apply)      |   | (openwiki ingest)            |
+---------------------------------+   +------------------------------+
```

---

## 2. Core Modules and Contracts

### `src/upstream-watcher.mjs`
- `fetchUpstreamRelease(options)`: Fetches package metadata from `https://registry.npmjs.org/openwiki/latest` with fallback to GitHub releases API.
- `checkUpstreamStatus(options)`: Reads persistent state, compares recorded version against upstream, and computes delta.
- `announceNewVersion(options)`: Dispatches structured operator alert with release notes URL and increment summary.
- `propagateUpdates(options)`: Iterates through registered repositories, re-generates markdown pages, and ingests content into knowledge stores.

### `src/refresh.mjs`
- `resolveGenerator(options)`: Updated to utilize the dynamically resolved latest version rather than a static string.

### `capability/index.mjs`
- `compareSemanticVersions(current, target)`: Pure semantic version analyzer returning positive, zero, or negative integer.
- `createPropagationPlan(options)`: Pure planner calculating target projects, required actions, and safety boundaries.
- `formatPropagationReceipt(receipt)`: Pure formatter generating standardized audit records.

---

## 3. Storage and State Isolation

- Persistent upstream metadata resides at `~/.agent/skills/total-recall/config/openwiki-upstream.json`.
- When custom paths are provided, state respects `TR_PLUGIN_STATE_DIR`.
- No sensitive API credentials or authorization tokens are stored within state documents.

<<<<<<< HEAD
## AUTO-REFRESH-01 — Auto-refresh succeeds and runs on every node

Read the full failed output; fix the failing repositories at source; separate non-git brains; record generation commit and time per repository.
=======
## AUTO-REFRESH-01

The refresh owner provides a read-only diagnostics mode. It reads task events through Total Recall's event service and reads local generator logs. Each generation attempt retains redacted stdout, stderr, exit code and signal in `openwiki/.refresh-attempt.json`. A separate `openwiki/.generation.json` stores the successfully generated source commit and completion time. Failed attempts never advance that receipt. Staleness uses the recorded commit range when available and retains the legacy time fallback. A non-git entry returns an explicit skip before credential resolution or generation. The CLI lists skips before failures, so the task output tail shows the failures. Synchronous and asynchronous execution share outcome validation and receipt persistence.

`generationMode` reads the durable run mode before choosing the command. An unfinished init resumes as init. The driver never deletes the queue. Interrupted attempts remain due even during the recent-run interval. Diagnostics defaults to the latest task event and accepts `--slot <local-minute>` for a retained event. It uses the running host's `TR_PACKAGE_ROOT`, or the development package when run in this checkout.
>>>>>>> meta-harness/route-mw9q6kem-1-codex
