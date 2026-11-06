# OpenWiki Fork & Plugin Bundle — Development Plan

**Project**: `OPENWIKI_FORK_AND_BUNDLE`  
**Target Repository**: `/Users/gregoryiteen/github/openwiki` & `/Users/gregoryiteen/github/tr-plugin-openwiki` & `/Users/gregoryiteen/github/total-recall`  
**Date**: 2026-11-04T00:38:00-07:00  
**Author**: Antigravity  
**Status**: In Progress  

---

Reproduce the untracked-bundler and non-TTY failures first. Then pin the build source, rebuild and compare the artifact, and verify that a clean installed host runs headless help and refresh with expected output, no fallback generator fetch, and an explicit nonzero failure path.

## 1. Work Breakdown Structure

FLEET-01: add the source-overlay builder in this owner, rebuild `vendor/openwiki.mjs` from the existing read-only fork, retain skills behavior and write provenance. Verify native help aliases, complete output, invalid arguments and provider-free startup failure using disposable children. Keep fork commit/rebuild, real generation/readback and installed/fleet gates explicitly unfinished.

Remove workflow creation before building, require the bundle for initialization and preserve existing files. Verify the rebuilt artifact omits the workflow writer and the host does not attempt a fallback initialization or remove a pre-existing file.

### Phase 1: Bundling Pipeline in OpenWiki Fork
- **Task 1.1**: Author `scripts/bundle.mjs` in `/Users/gregoryiteen/github/openwiki` using `esbuild`.
  - Implement `react-devtools-core` virtual stub.
  - Implement `better-sqlite3` -> `node:sqlite` shim.
  - Configure `mainFields: ["module", "main"]` and Node 22 ESM target.
  - Inject accurate package version stamp into bundle.
- **Task 1.2**: Add `"bundle"` script to `openwiki/package.json` (`node scripts/bundle.mjs`).
- **Task 1.3**: Execute bundle build and verify standalone functionality (`node dist/openwiki.bundle.mjs --help`).

### Phase 2: Vendoring into Plugin Repository (`tr-plugin-openwiki`)
- **Task 2.1**: Create `vendor/` directory in `/Users/gregoryiteen/github/tr-plugin-openwiki`.
- **Task 2.2**: Copy `dist/openwiki.bundle.mjs` to `tr-plugin-openwiki/vendor/openwiki.mjs` and set executable permissions.
- **Task 2.3**: Update `src/refresh.mjs` in `tr-plugin-openwiki` to resolve `vendor/openwiki.mjs` as Tier 1 primary generator.
- **Task 2.4**: Update `tr-plugin-openwiki/package.json`:
  - Add `"vendor/"` to `files`.
  - Remove `"openwiki": "^0.7.3"` from `dependencies`.
- **Task 2.5**: Run test suite in `tr-plugin-openwiki` (`npm test`) and verify 100% pass rate.

### Phase 3: Total Recall Core Scaffold & Brain Synchronization
- **Task 3.1**: Synchronize `tr-plugin-openwiki` files (`vendor/openwiki.mjs`, `src/refresh.mjs`, `cli.mjs`, `src/config.mjs`, `package.json`) to:
  - `scaffold/.agent/skills/total-recall/plugins/openwiki/`
  - `~/.agent/skills/total-recall/plugins/openwiki/`
- **Task 3.2**: Run `node scripts/sync-scaffold-plugins.mjs` (or regenerate `scripts/scaffold-plugins.json`) to update checksum manifests.
- **Task 3.3**: Verify `node bin/total-recall.mjs openwiki refresh` resolves via `bundled plugin generator`.

### Phase 4: Verification, Audit, & Commit
- **Task 4.1**: Execute full test suite (`npm test`) in `total-recall` and `tr-plugin-openwiki`.
- **Task 4.2**: Verify clean git status and update project tracking documents with action logs.
- **Task 4.3**: Await explicit operator confirmation before git push.
