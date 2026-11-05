# OpenWiki Fork & Plugin Bundle — Architecture Document

**Project**: `OPENWIKI_FORK_AND_BUNDLE`  
**Target Repository**: `/Users/gregoryiteen/github/openwiki` & `/Users/gregoryiteen/github/tr-plugin-openwiki` & `/Users/gregoryiteen/github/total-recall`  
**Date**: 2026-11-04T00:38:00-07:00  
**Author**: Antigravity  
**Status**: In Progress  

---

## 1. Architectural Overview

```mermaid
flowchart TD
    subgraph OpenWiki Fork ["/Users/gregoryiteen/github/openwiki"]
        SRC["TypeScript Source (src/cli/cli.tsx)"]
        SHIM["Node 22 native node:sqlite Adapter (replaces better-sqlite3)"]
        ESBUILD["esbuild Bundler (scripts/bundle.mjs)"]
        BUNDLE["Standalone Bundle (dist/openwiki.bundle.mjs)"]
        
        SRC --> ESBUILD
        SHIM --> ESBUILD
        ESBUILD --> BUNDLE
    end

    subgraph Plugin ["tr-plugin-openwiki"]
        VENDOR["vendor/openwiki.mjs"]
        REFRESH["src/refresh.mjs (resolveGenerator)"]
        CLI["cli.mjs (refresh / config / probe)"]
        
        BUNDLE -. "copy / vendor" .-> VENDOR
        VENDOR --> REFRESH
        REFRESH --> CLI
    end

    subgraph Total Recall ["Total Recall Host / Mesh"]
        SCAFFOLD["scaffold/.agent/skills/total-recall/plugins/openwiki"]
        BRAIN["~/.agent/skills/total-recall/plugins/openwiki"]
        
        VENDOR -. "sync" .-> SCAFFOLD
        VENDOR -. "sync" .-> BRAIN
    end
```

---

## 2. Component Specifications

### 2.1 OpenWiki Bundler (`openwiki/scripts/bundle.mjs`)
- **Engine**: `esbuild`
- **Target**: `node22`
- **Format**: `esm`
- **Banner**:
  ```javascript
  import { createRequire } from "node:module";
  const require = createRequire(import.meta.url);
  ```
- **Plugins / Interceptions**:
  1. `react-devtools-core`: Intercepted and mapped to a virtual module returning `export default undefined;`.
  2. `better-sqlite3`: Intercepted and replaced by a pure JavaScript adapter around Node 22's built-in `node:sqlite` (`DatabaseSync`).
  3. `jsonc-parser`: Resolved via `mainFields: ["module", "main"]` to prevent UMD require failures.
  4. Version injection: Replaces `OPENWIKI_VERSION` resolution with literal version string from `openwiki/package.json`.
- **Output**: `openwiki/dist/openwiki.bundle.mjs` (minified, single file, standalone executable).

### 2.2 `node:sqlite` Adapter Specification
`@langchain/langgraph-checkpoint-sqlite` depends on `better-sqlite3`'s interface:
- `new Database(path)`
- `db.exec(sql)`
- `db.prepare(sql)` returning statement with `.run(...args)`, `.get(...args)`, `.all(...args)`
- `db.pragma(str)`
- `db.transaction(fn)` returning a wrapped callable that executes within `BEGIN` / `COMMIT` / `ROLLBACK`.

The adapter wraps `node:sqlite`'s `DatabaseSync` class to supply this exact contract synchronously without external C++ compilation:
```javascript
import { DatabaseSync } from "node:sqlite";

export default function Database(filename, options) {
  const db = new DatabaseSync(filename || ":memory:");
  db.pragma = (str) => {
    try { db.exec(`PRAGMA ${str};`); } catch {}
  };
  db.transaction = (fn) => (...args) => {
    db.exec("BEGIN");
    try {
      const res = fn(...args);
      db.exec("COMMIT");
      return res;
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  };
  return db;
}
```

### 2.3 Plugin Generator Resolution (`tr-plugin-openwiki/src/refresh.mjs`)
Update `resolveGenerator()` priority order:
1. **Tier 1 (Primary)**: `path.join(root, 'vendor', 'openwiki.mjs')`
   - Command: `process.execPath`
   - Args: `[candidate]`
   - Via: `'bundled plugin generator'`
2. **Tier 2 (Fallback)**: `path.join(root, 'node_modules', '.bin', 'openwiki')`
3. **Tier 3 (Local CWD)**: `path.join(process.cwd(), 'node_modules', '.bin', 'openwiki')`
4. **Tier 4 (PATH)**: `which openwiki`
5. **Tier 5 (Cached NPX)**: `~/.npm/_npx/.../openwiki`
6. **Tier 6 (Network NPX)**: `npx --yes openwiki@...`

### 2.4 Packaging & File Manifest (`tr-plugin-openwiki/package.json`)
- Add `"vendor/"` to `files` array.
- Remove `"openwiki": "^0.7.3"` from `dependencies`.
- Keep `@gregiteen/ssss-cli: "0.14.3"`.
- Ensure clean npm packaging without external generator bloat.
