# OpenWiki Fork & Plugin Bundle — Audit Document

**Project**: `OPENWIKI_FORK_AND_BUNDLE`  
**Target Repository**: `/Users/gregoryiteen/github/openwiki` & `/Users/gregoryiteen/github/tr-plugin-openwiki` & `/Users/gregoryiteen/github/total-recall`  
**Date**: 2026-11-04T00:38:00-07:00  
**Author**: Antigravity  
**Status**: In Progress
> **Audit Status**: Complete
> **Audited commit**: 56ad946 (owner working tree; fork at aa2eaec plus changes)

---

## 1. Executive Summary

### November 5 capability re-audit

**Scope and method / inventory:** Reviewed the fork's working tree, owner bundle, loader, package and prior checks. `git ls-files scripts/bundle.mjs` in the fork returns nothing; the file is untracked and the fork's package and ingestion implementation are modified.

**Runtime surface / data and state:** The plugin resolves the packaged generator for `refresh`/`generate`. The generator writes wiki projections in the selected worktree; explicit ingestion and canonical memory use the host owner.

**Integrations / security and privacy:** [Upstream OpenWiki](https://github.com/langchain-ai/openwiki) documents a distinct noninteractive path. Scope any provider-enabled run to a disposable repo and Auth-owned credential; never bundle provider configuration, local stores or environment files.

**Quality baseline:** Owner namespace help exits 0. In a non-TTY child, `node vendor/openwiki.mjs --help` prints an Ink raw-mode error but exits 0. Owner `npm test` in a fresh HOME fails the legacy global-vault assumption. The reduced capability-only brick was independently vendored and loaded with no host CLI; it does not exercise this generator.

**Standing-rule conflicts / debt and dead code:** The earlier help/refresh evidence does not prove a reproducible artifact, and false-success exits are possible. Require an output/readback check independent of exit code and tty behavior.

**Deploy and operations / content and product fit:** Verify an artifact built from pinned sources, package contents and hash, headless run and private-state exclusions before synchronizing the default host copy. A registry lookup for the generator is different from a configured generation provider call.

**Findings register:**

| ID | Priority | Evidence and disposition |
| --- | --- | --- |
| A-001 | P1 | Fork bundler is untracked at `aa2eaec`; record a reproducible source and build receipt here. |
| A-002 | P1 | Vendored help reports a non-TTY failure with exit 0; prove headless help/generation, explicit failure and output readback here. |

**Impact on the requested change / decisions:** Keep the vendored-generator work in this project; the card and reduced brick remain independent acceptance surfaces. The snapshot establishes the gap; it does not require a production generation run.

### Historical intake

### FLEET-01 owner implementation audit — 2026-11-05

Disposable-HOME, piped `node vendor/openwiki.mjs --help` reproduced exit 0 with Ink's raw-mode error on stdout instead of usable help. The fork already exports `getHelpText()` but routes help through the interactive App. Repair the bundled entry with an owner-held build-time source overlay, using that formatter before Ink rendering. Read the fork only; preserve its untracked bundler and modified source. Rebuild provenance must identify the actual dirty inputs, not claim a committed reproducible fork.

Both fork entry points request workflow creation for code initialization. The owner currently deletes that path after the child exits, including a pre-existing file. [GitHub's workflow documentation](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows) confirms that a workflow can run on a schedule when checked in at that path. Total Recall's daemon owns recurrence, so the bundled generator must never write the workflow and the owner must preserve existing files.

Current official references read November 5: [Ink raw-mode support](https://github.com/vadimdemedes/ink#israwmodesupported), [Node process exit/output](https://nodejs.org/api/process.html#processexitcode), and [esbuild source loading](https://esbuild.github.io/plugins/#on-load-callbacks). No matching Ink/Node reference was found in the supplied harness-doc cache indexes; the official live references were read. Use `process.exitCode` and natural stream flushing. Verify real help, invalid arguments and provider-free startup failure in isolated children. Provider generation/readback, fork commit provenance and installed/fleet synchronization remain separate live gates.

Total Recall uses OpenWiki for automated multi-repository knowledge graph generation, architecture mapping, and documentation wiki maintenance across registered projects. In the previous implementation (v0.1.7), `tr-plugin-openwiki` relied on an external npm dependency (`openwiki@^0.7.3`) and a heuristic search for an executable binary in `node_modules/.bin/openwiki`, PATH, or an external `npx --yes openwiki@0.7.3` invocation over the network.

This setup created operational friction:
1. External network dependencies during documentation refresh (`npx` timeouts, registry hiccups, rate limiting).
2. Heavy node_modules footprints (100MB+) that violate the principle of light, self-contained plugin distributions across the mesh and shared brain.
3. Inability to fix upstream issues or customize behaviors directly in the generator without upstream PR turnaround.
4. Native C++ binary dependencies (`better-sqlite3` via `@langchain/langgraph-checkpoint-sqlite`) that require platform-specific native addons, preventing portable execution across macOS and Linux mesh nodes.

The operator has directed: **"fork openwiki and bundle the code in the plugin"**.

---

## 2. Inventory & Current State Audit

### 2.1 Repositories Involved

1. **OpenWiki Fork**:
   - Location: `/Users/gregoryiteen/github/openwiki`
   - Remotes:
     - `origin`: `https://github.com/gregiteen/openwiki.git` (GitHub fork)
     - `upstream`: `https://github.com/langchain-ai/openwiki.git`
   - Upstream commit level: `aa2eaec` (past v0.7.3 release)
   - Status: Fork exists, pnpm dependencies install and build cleanly (`dist/cli/cli.js`).
   - Bundle capability: Missing. OpenWiki upstream outputs unbundled TypeScript compilation into `dist/`, retaining hundreds of node_modules references.

2. **OpenWiki Plugin**:
   - Location: `/Users/gregoryiteen/github/tr-plugin-openwiki`
   - Remotes: `origin`: `https://github.com/gregiteen/tr-plugin-openwiki.git`
   - Version: `0.1.7`
   - Manifest: `plugin.json` declaring `openwiki` capability and subcommands (`probe`, `hubs`, `ingest`, `bootstrap`, `refresh`, `watch`, `propagate`, `config`).
   - Generator Resolution (`src/refresh.mjs`): Searches local node_modules, global node_modules, PATH, npx cache, and network npx. Lacks bundled binary support.
   - Package dependency: Declares `"openwiki": "^0.7.3"`.

3. **Total Recall Core Scaffold & Brain**:
   - Locations:
     - Scaffold: `/Users/gregoryiteen/github/total-recall/scaffold/.agent/skills/total-recall/plugins/openwiki`
     - Global Brain: `~/.agent/skills/total-recall/plugins/openwiki`
   - Must receive synchronized copies of the plugin and the bundled generator.

### 2.2 Technical Challenges in Bundling OpenWiki

1. **Native Addon Dependency (`better-sqlite3`)**:
   - `@langchain/langgraph-checkpoint-sqlite` statically imports `better-sqlite3`.
   - Node 22+ includes native SQLite (`node:sqlite` via `DatabaseSync`).
   - Solution: Polyfill/shim `better-sqlite3` during bundling using `node:sqlite`. Provides identical `prepare()`, `exec()`, and `transaction()` APIs without any C++ compilation or `.node` binary files.

2. **Optional Dynamic Dependencies (`react-devtools-core`)**:
   - Ink imports `react-devtools-core` which is not packaged in production builds.
   - Solution: Resolve stub returning `export default undefined;` during bundling.

3. **Package Formats & Module Resolution**:
   - `jsonc-parser` uses UMD by default in commoncjs imports, which breaks when bundling ESM with top-level await.
   - Solution: Set `mainFields: ["module", "main"]` in esbuild to prioritize ESM sources.

4. **Self-Version Resolution**:
   - `src/version.ts` walks directory trees looking for `package.json` with `name === "openwiki"`.
   - In a standalone bundle, this returns `0.0.0-unknown`.
   - Solution: Inject build-time constant for `OPENWIKI_VERSION` (e.g. `0.7.3`).

5. **Bundle Size**:
   - Full unminified bundle: ~38MB.
   - Minified bundle: ~17MB.
   - Entirely self-contained in a single executable `.mjs` file that executes cleanly with Node 22+ (`node vendor/openwiki.mjs`).

---

## 3. Gap Analysis

| Requirement | Current State | Target State |
| :--- | :--- | :--- |
| **OpenWiki Fork** | Local clone and GitHub remote exist, but no bundling pipeline or fork branding exists. | Fork has `scripts/bundle.mjs` and `pnpm run bundle` producing zero-dependency standalone ESM bundle. |
| **Native C++ Addons** | Requires `better-sqlite3.node` binding. | Replaced by pure `node:sqlite` shim; zero native dependencies. |
| **Plugin Distribution** | Relies on external `node_modules/openwiki` or network `npx`. | Bundled `openwiki.mjs` vendored directly inside `tr-plugin-openwiki/vendor/openwiki.mjs`. |
| **Generator Resolution** | Checks `node_modules/.bin` and network `npx`. | Checks `pluginRoot/vendor/openwiki.mjs` first, executing via `process.execPath`. |
| **Dependencies** | Declares `"openwiki": "^0.7.3"`. | Removed from runtime dependencies; plugin is 100% self-contained. |
| **Scaffold & Global Sync** | Scaffold reflects previous unbundled state. | Scaffold and global brain updated with bundled binary and updated checksums in `scaffold-plugins.json`. |

---

## 4. Risks & Mitigations

1. **Risk**: Node runtime version compatibility on mesh nodes.  
   **Mitigation**: Total Recall standard runtime is Node >= 22.22.0. Both `node:sqlite` and modern ESM features are standard in this environment.
2. **Risk**: Bundle size in Git repository and scaffold.  
   **Mitigation**: Minified bundle is ~17MB, perfectly manageable for a bundled CLI tool, eliminating hundreds of individual files in `node_modules`.
3. **Risk**: Upstream changes breaking fork.  
   **Mitigation**: Fork tracks `upstream` remote (`langchain-ai/openwiki`), allowing clean rebase/cherry-pick while retaining bundle scripts.
