# OpenWiki Configuration & Cheap Model Routing — Architecture

**Project**: OPENWIKI_CONFIG_AND_CHEAP_MODEL_ROUTING  
**Target Plugin**: `tr-plugin-openwiki` (v0.1.7)  
**Date**: 2026-11-03  
**Status**: Completed  

---

## 1. System Architecture Overview

`tr-plugin-openwiki` interfaces between repository source files, Total Recall's SSSS memory vault, and external documentation generator CLIs. The configuration subsystem introduces a deterministic configuration manager that governs model routing, credential resolution, local engine execution, and fleet governance.

```
+-------------------------------------------------------------------+
| Total Recall Operator / CLI / Bespoke Card Deck                  |
+-------------------------------------------------------------------+
       |                                              |
       v                                              v
[ openwiki config set/get/show ]             [ openwiki refresh --apply ]
       |                                              |
       v                                              v
+-------------------------------+            +-------------------------------+
| OpenWiki Configuration Module |<-----------| OpenWiki Refresh Driver       |
| (src/config.mjs)              |            | (src/refresh.mjs)             |
+-------------------------------+            +-------------------------------+
       |                                              |
       v                                              | [Resolves Key via auth]
[ ~/.agent/.../config/openwiki.json ]                 v
                                             +-------------------------------+
                                             | total-recall auth secret get  |
                                             +-------------------------------+
                                                      |
                                                      v
                                             +-------------------------------+
                                             | Local Vendored Binary         |
                                             | (node_modules/.bin/openwiki)  |
                                             | [--init|--update -p --modelId]|
                                             +-------------------------------+
```

---

## 2. Configuration Store Specification

### 2.1 Schema Definition
```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "OpenWikiConfig",
  "type": "object",
  "properties": {
    "provider": {
      "type": "string",
      "enum": ["openrouter", "google", "custom"],
      "default": "openrouter"
    },
    "model": {
      "type": "string",
      "minLength": 1,
      "default": "deepseek/deepseek-v4.1-flash"
    },
    "fallback_model": {
      "type": "string",
      "minLength": 1,
      "default": "qwen/qwen-2.5-coder-32b-instruct"
    },
    "max_tokens": {
      "type": "integer",
      "minimum": 512,
      "maximum": 131072,
      "default": 4096
    },
    "timeout_ms": {
      "type": "integer",
      "minimum": 30000,
      "maximum": 1800000,
      "default": 300000
    }
  },
  "required": ["provider", "model"]
}
```

### 2.2 Storage Resolution
The configuration store path is resolved deterministically:
1. `OPENWIKI_CONFIG_PATH` environment variable override (for unit testing).
2. Global skill config: `path.join(os.homedir(), '.agent', 'skills', 'total-recall', 'config', 'openwiki.json')`.
3. Local fallback: `path.join(process.cwd(), '.agent', 'skills', 'total-recall', 'config', 'openwiki.json')`.

---

## 3. Execution Pipeline & Credential Resolution

When `refreshProject()` is invoked:
1. It loads active configuration via `loadOpenWikiConfig()`.
2. It determines the model identifier: `config.model` (defaulting to `deepseek/deepseek-v4.1-flash`).
3. It determines the appropriate secret key name based on `config.provider`:
   * `openrouter` -> `OPENROUTER_API_KEY`
   * `google` -> `GOOGLE_API_KEY`
4. It resolves the secret exclusively via `resolveKey()` through `total-recall auth secret get`. No ambient environment lookups occur.
5. It inspects repository wiki state:
   * If `!hasWiki(project.root)`, it removes stale `.run.json` markers and prepares `--init`.
   * If pages already exist, it prepares `--update`.
6. It appends `--modelId <configuredModel>` to the execution arguments.
7. It locates the generator via `resolveGenerator()`, prioritizing `PLUGIN_ROOT/node_modules/.bin/openwiki` before PATH or cache, eliminating `npx` network executions.

---

## 4. Multi-Screen Card Architecture (`ui/card.js`)

The card face defines four bespoke screens accessible via tabs:
1. **Hubs Screen (`hubs`)**: Live documentation hubs, line statistics, and manual ingestion triggers.
2. **Configuration Screen (`config`)**: Provider selector, primary model input, fallback model input, token limits, timeout controls, quick model preset chips, and Total Recall Auth status indicator.
3. **Fleet Refresh Screen (`refresh`)**: Registered repository inventory, health status badges (`CURRENT`, `DUE`, `MISSING WIKI`), and fleet regeneration triggers.
4. **Upstream Watcher Screen (`upstream`)**: Recorded version vs latest registry version, watcher health, and fleet propagation triggers.
