# OpenWiki Configuration & Cheap Model Routing — Audit

**Project**: OPENWIKI_CONFIG_AND_CHEAP_MODEL_ROUTING  
**Target Plugin**: `tr-plugin-openwiki` (v0.1.7)  
**Date**: 2026-11-03  
**Status**: Completed  

---

## 1. Executive Summary

`tr-plugin-openwiki` serves as Total Recall's multi-repository documentation and knowledge-graph engine. It discovers repository hubs, bootstraps wiki page templates, links markdown documents, and indexes content into Total Recall's SSSS memory vault under categories `openwiki-hubs` and `openwiki-articles`.

An operational audit revealed critical defects during automated documentation refresh cycles:
1. **Missing Configuration Interface**: Unlike core peer plugins (`domains`, `phone`, `csearch`), `tr-plugin-openwiki` had zero configuration subcommands (`openwiki config` was absent).
2. **Unbounded Model Dispatch**: When `openwiki refresh --apply` executed, it invoked the generator without a `--modelId` argument. The upstream tool defaulted to expensive, high-token models (`gpt-5.6-terra` / 131,072 token context window), causing immediate HTTP 429 quota exhaustion or HTTP 402 credit balance errors.
3. **Flawed Credential Resolution**: The refresh harness contained an ambient environment fallback checking `env[name]` before querying the Total Recall auth store, violating the rule that credentials route through the auth plugin exclusively.
4. **Fleet Skipping Defect**: The refresh driver checked `hasWiki()` and marked 42 repositories as `skipped` rather than initializing their documentation. Every registered repository is expected to have an active wiki.
5. **Fragile NPX Network Dependency**: The plugin shelled out to external `npx openwiki@0.7.3` over the network, triggering interactive installation prompts, unhandled `.run.json` lockfile conflicts, and black-box failures.

---

## 2. Codebase Inspection Findings

### 2.1 Manifest & CLI Discrepancies (`plugin.json` & `cli.mjs`)
* In `plugin.json`, `cli.subcommands` declared `status`, `hubs`, `ingest`, `bootstrap`, `probe`, `refresh`, `watch`, and `propagate`.
* There was no declaration for `config`, `settings`, or model selection.
* Users and automated agents had no mechanism to configure model endpoints, prompt token budgets, or fallback providers.

### 2.2 Refresh Execution Analysis (`src/refresh.mjs`)
* Function `refreshProject()` called `openwiki` via `spawnSync`:
  ```javascript
  const result = run(command, [...args, '--update', '-p'], {
    cwd: project.root,
    env: { ...process.env, OPENROUTER_API_KEY: key },
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
    timeout: timeoutMs,
  });
  ```
* No `--modelId` flag was passed.
* Upstream `openwiki@0.7.3` documentation verifies that `--modelId <model>` is a supported command-line flag.
* Without `--modelId`, the tool defaulted to OpenAI (`gpt-5.6-terra`) or heavy OpenRouter models that request 131k tokens, overflowing accounts with standard developer balances.
* Repositories without `openwiki/` directories were skipped instead of being initialized via `--init`.

### 2.3 Benchmark & Cost Evidence
* **OpenRouter `deepseek/deepseek-v4.1-flash`**:
  * Input cost: $0.15 - $0.30 / 1M tokens (cached tokens drop to $0.025 / 1M tokens).
  * Output cost: $0.48 - $1.20 / 1M tokens.
  * Context window: 1,000,000 tokens.
  * Speed: 211 - 545 tokens/second.
  * Coding benchmark evaluation: Strong Pareto gains on Vibe Code Bench and Vals Index.
* **OpenRouter `qwen/qwen-2.5-coder-32b-instruct`**:
  * Input cost: $0.07 / 1M tokens, Output cost: $0.14 / 1M tokens.
  * Outstanding technical syntax and markdown table rendering.

---

## 3. Remediation Scope Completed

1. Implemented `openwiki config` subcommand (`get`, `set`, `show`, `reset`) in `cli.mjs` and declared it in `plugin.json`.
2. Created persistent settings storage under Total Recall's standard plugin configuration directory (`config/openwiki.json`).
3. Set the default provider to `openrouter` and default model to `deepseek/deepseek-v4.1-flash`, with `qwen/qwen-2.5-coder-32b-instruct` as fallback.
4. Installed `openwiki@0.7.3` locally within plugin dependencies, eliminating `npx` network executions.
5. Updated `src/refresh.mjs` to resolve the configured model, append `--modelId` to generator calls, and remove ambient `process.env` lookups.
6. Refactored fleet governance to dispatch `--init` for uninitialized repositories and `--update` for existing wikis across all 60 registered repositories.
7. Rebuilt the card face (`ui/card.js`) with four bespoke screens (`hubs`, `config`, `refresh`, `upstream`), model preset chips, and live fleet status badges.
8. Authored comprehensive test coverage verifying configuration validation, local generator resolution, and CLI parameter propagation.
