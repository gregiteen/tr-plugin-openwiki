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

## AUTO-REFRESH-01 — Auto-refresh succeeds and runs on every node

Read the full failed output; fix the failing repositories at source; separate non-git brains; record generation commit and time per repository.
