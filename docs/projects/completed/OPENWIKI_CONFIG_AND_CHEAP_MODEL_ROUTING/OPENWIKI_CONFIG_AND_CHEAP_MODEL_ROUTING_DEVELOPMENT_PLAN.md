# OpenWiki Configuration & Cheap Model Routing — Development Plan

**Project**: OPENWIKI_CONFIG_AND_CHEAP_MODEL_ROUTING  
**Target Plugin**: `tr-plugin-openwiki` (v0.1.7)  
**Date**: 2026-11-03  
**Status**: Completed  

---

## 1. Overview & Phased Roadmap

This plan executed across six sequential phases with complete verification at each stage:
* **Phase 1**: Configuration Engine (`src/config.mjs`)
* **Phase 2**: CLI Integration (`cli.mjs` & `plugin.json`)
* **Phase 3**: Refresh Driver Forwarding & Fleet Initialization (`src/refresh.mjs`)
* **Phase 4**: Local Engine Ownership & Vendor Installation (`package.json`)
* **Phase 5**: Bespoke Multi-Screen Card UI (`ui/card.js`)
* **Phase 6**: Automated Unit Testing & Total Recall Scaffold Sync

---

## 2. Phase Breakdown & Execution Evidence

### Phase 1: Configuration Engine
* Created `src/config.mjs` exporting:
  * `DEFAULT_OPENWIKI_CONFIG` (`provider: 'openrouter'`, `model: 'deepseek/deepseek-v4.1-flash'`, `fallback_model: 'qwen/qwen-2.5-coder-32b-instruct'`, `max_tokens: 4096`, `timeout_ms: 300000`)
  * `resolveConfigPath(options)`
  * `loadOpenWikiConfig(options)`
  * `saveOpenWikiConfig(config, options)`
  * `setOpenWikiConfigValue(key, value, options)`
  * `resetOpenWikiConfig(options)`
* Enforced schema bounds, provider whitelisting, and atomic writes.

### Phase 2: CLI Integration
* In `cli.mjs`:
  * Implemented `configCommand(args)` handling `show`, `get <key>`, `set <key> <val>`, and `reset`.
  * Supported clean JSON output with `--json`.
  * Added `config` to CLI help output and registered in `IMPLEMENTED`.
* In `plugin.json`:
  * Added `config` subcommand declaration to `cli.subcommands`.
  * Declared `secrets` array with `OPENROUTER_API_KEY` and `GOOGLE_API_KEY`.

### Phase 3: Refresh Driver Forwarding & Fleet Initialization
* In `src/refresh.mjs`:
  * Resolved the configured model and passed `['--modelId', selectedModel]` into execution arguments.
  * Removed the skipping condition for uninitialized repositories in `cli.mjs` and `src/refresh.mjs`.
  * Dispatched `--init` for repositories lacking a wiki and `--update` for existing ones.
  * Cleared stale `.run.json` markers on fresh initialization runs.
  * Removed ambient `process.env` lookups, enforcing strict resolution through `total-recall auth secret get`.

### Phase 4: Local Engine Ownership & Vendor Installation
* In `package.json`:
  * Installed `openwiki@0.7.3` directly into dependencies.
  * Resolved local binary path at `PLUGIN_ROOT/node_modules/.bin/openwiki`, eliminating `npx` network executions.

### Phase 5: Bespoke Multi-Screen Card UI
* In `ui/card.js`:
  * Declared static and instance `screens` getters returning `hubs`, `config`, `refresh`, and `upstream`.
  * Built header screen tab switcher with active screen management.
  * Built Configuration screen with inputs for provider, primary model, fallback model, token limits, and timeout.
  * Added quick model preset chips (DeepSeek V4.1 Flash, Qwen 2.5 Coder 32B, Gemini 2.5 Flash-Lite).
  * Built Fleet Refresh screen reporting repository inventory and status badges (`CURRENT`, `DUE`, `MISSING WIKI`).

### Phase 6: Automated Testing & Scaffold Sync
* Authored `test/config.test.mjs` testing config operations, atomicity, and schema validation.
* Updated `test/refresh.test.mjs` asserting `--init` and `--modelId` dispatch.
* Updated `test/card-logic.test.mjs` asserting screens getter and configuration deck components.
* Executed `npm test` with 45 passing tests (100% pass rate).
* Ran `node scripts/sync-scaffold-plugins.mjs` and verified Total Recall integrity checks.
