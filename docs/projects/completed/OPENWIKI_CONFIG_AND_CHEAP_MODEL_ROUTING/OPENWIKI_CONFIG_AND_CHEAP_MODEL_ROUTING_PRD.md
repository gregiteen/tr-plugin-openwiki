# OpenWiki Configuration & Cheap Model Routing — Product Requirements Document (PRD)

**Project**: OPENWIKI_CONFIG_AND_CHEAP_MODEL_ROUTING  
**Target Plugin**: `tr-plugin-openwiki` (v0.1.7)  
**Date**: 2026-11-03  
**Status**: Completed  

---

## 1. Problem Statement

Automated OpenWiki documentation refreshes previously failed due to unconstrained model calls and an incomplete plugin architecture. Because `tr-plugin-openwiki` lacked a configuration subsystem, the underlying documentation generator defaulted to expensive frontier models that depleted developer token quotas and crashed with HTTP 429 or HTTP 402 errors. Furthermore, 42 registered repositories lacked wikis because the refresh driver skipped repositories without existing markdown pages rather than initializing them. Finally, executing through `npx` over the network introduced external lockfile crashes and interactive terminal stalls.

---

## 2. Goals & Success Criteria

### 2.1 Goals
* Expose a complete, native `total-recall openwiki config` CLI command.
* Allow operators to configure `provider`, `model`, `fallback_model`, `max_tokens`, and `timeout_ms`.
* Default all automated documentation runs to `deepseek/deepseek-v4.1-flash` via OpenRouter.
* Vendor `openwiki@0.7.3` locally within plugin dependencies to eliminate external `npx` network executions.
* Govern all 60 registered repositories: dispatch `--init` for uninitialized repositories and `--update` for existing wikis.
* Eliminate quota exhaustion and credit errors during `total-recall openwiki refresh --apply`.
* Deliver a bespoke multi-screen card face providing direct configuration and fleet status reporting.
* Maintain 100% test pass rate with zero regression across all capabilities.

### 2.2 Success Criteria
1. Running `total-recall openwiki config show` returns the active configuration in clean human-readable and JSON formats.
2. Running `total-recall openwiki config set model <id>` updates the persistent configuration file with atomic validation.
3. Running `total-recall openwiki config get <key>` prints the exact value for scripting.
4. Running `total-recall openwiki refresh --apply` forwards `--modelId <model>` to the local generator executable.
5. All 60 registered repositories are tracked (18 with pages, 42 uninitialized).
6. Credentials route strictly through Total Recall Auth via `total-recall auth secret get`.
7. All 45 tests in `test/*.test.mjs` pass cleanly.

---

## 3. Detailed Requirements

### 3.1 CLI Interface Specification
* **Command**: `total-recall openwiki config`
* **Subcommands & Options**:
  * `openwiki config show [--json]` — Display current configuration.
  * `openwiki config get <key> [--json]` — Retrieve a single configuration value.
  * `openwiki config set <key> <value> [--json]` — Update a configuration value with schema validation.
  * `openwiki config reset [--json]` — Restore factory defaults.
* **Supported Configuration Keys**:
  * `provider`: Model provider (`openrouter`, `google`, `custom`). Default: `openrouter`.
  * `model`: Model identifier. Default: `deepseek/deepseek-v4.1-flash`.
  * `fallback_model`: Secondary model identifier. Default: `qwen/qwen-2.5-coder-32b-instruct`.
  * `max_tokens`: Maximum tokens budget per request. Default: `4096`.
  * `timeout_ms`: Maximum execution duration per project. Default: `300000` (5 minutes).

### 3.2 Manifest Updates (`plugin.json`)
* Add `config` subcommand definition to `cli.subcommands` with complete argument schemas and descriptions.
* Declare required secrets: `OPENROUTER_API_KEY` and `GOOGLE_API_KEY`.
* Declare configuration read and write effects accurately.

### 3.3 Storage Specification
* Configuration persists under Total Recall's standard skill config path:
  `~/.agent/skills/total-recall/config/openwiki.json`
* Fallback to project-local `.agent/skills/total-recall/config/openwiki.json` when operating in local brain mode.
* Atomic file writes using temporary file swap to prevent corruption during concurrent runs.

### 3.4 Generator Integration & Fleet Initialization (`src/refresh.mjs`)
* Read the active configuration during `refreshProject()`.
* Append `--modelId <configuredModel>` to the generator arguments.
* Extract credential via `total-recall auth secret get` corresponding to the configured provider (`OPENROUTER_API_KEY` for openrouter).
* Remove ambient `process.env` lookups.
* Dispatch `--init` when a project lacks a wiki and `--update` when pages exist.
* Clear stale `.run.json` markers on fresh initialization runs.
