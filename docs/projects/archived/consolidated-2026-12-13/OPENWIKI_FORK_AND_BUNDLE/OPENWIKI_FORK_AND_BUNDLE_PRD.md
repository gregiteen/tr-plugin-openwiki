# OpenWiki Fork & Plugin Bundle — Product Requirements Document (PRD)

**Project**: `OPENWIKI_FORK_AND_BUNDLE`  
**Target Repository**: `/Users/gregoryiteen/github/openwiki` & `/Users/gregoryiteen/github/tr-plugin-openwiki` & `/Users/gregoryiteen/github/total-recall`  
**Date**: 2026-11-04T00:38:00-07:00  
**Author**: Antigravity  
**Status**: In Progress  

---

The acceptance artifact must reproduce from identified fork source, answer headless help without terminal errors, and prove the installed noninteractive generator through actual output readback. A zero exit without usable output fails acceptance. Keep provider calls and generator binary acquisition separately observable.

## 1. Problem Statement

FLEET-01 owner acceptance: native `--help`/`-h` must produce complete parser-owned text with no Ink error in a non-TTY process; invalid arguments must exit nonzero. Keep the fork unchanged and ship a reviewable source overlay/build receipt with the owner artifact. This does not certify paid generation, committed-fork reproduction or installed/fleet parity.

Project initialization must use the policy-compliant bundled generator. Preserve existing files at the old workflow path and schedule recurring refresh through Total Recall.

OpenWiki is the core knowledge graph and documentation wiki engine for Total Recall. Previously, `tr-plugin-openwiki` was dependent on external installation of `openwiki` via npm or ad-hoc invocation of `npx --yes openwiki@0.7.3`. This introduced severe external network dependencies, inconsistent runtime environments across devices on the mesh, large node_modules directories, and reliance on upstream packages that carry native C++ binary dependencies (`better-sqlite3`).

The objective is to establish an owned fork of `openwiki` (`gregiteen/openwiki`), build a standalone, zero-native-dependency bundle of the generator CLI, and bundle that executable directly inside `tr-plugin-openwiki`.

---

## 2. Goals & Success Criteria

### 2.1 Goals
1. Maintain the official fork under `https://github.com/gregiteen/openwiki.git` with upstream sync capabilities.
2. Implement a deterministic bundling script in `openwiki` (`scripts/bundle.mjs`) producing a self-contained, single-file ESM executable (`dist/openwiki.bundle.mjs`).
3. Replace native `better-sqlite3` bindings with Node 22 native `node:sqlite` (`DatabaseSync`), removing all platform-dependent C++ binary addons.
4. Place the bundled generator into `tr-plugin-openwiki/vendor/openwiki.mjs` and update `package.json` to bundle this file.
5. Update `resolveGenerator()` in `tr-plugin-openwiki/src/refresh.mjs` to prioritize the bundled `vendor/openwiki.mjs` above all other resolution methods.
6. Remove external `"openwiki"` from `dependencies` in `tr-plugin-openwiki/package.json`.
7. Synchronize the updated plugin to Total Recall scaffold (`scaffold/.agent/skills/total-recall/plugins/openwiki/`) and the operator's active brain (`~/.agent/skills/total-recall/plugins/openwiki/`).
8. Update `scripts/scaffold-plugins.json` manifest checksums.
9. Ensure all tests in `tr-plugin-openwiki` pass and that `total-recall openwiki refresh` executes properly without network or external npm binaries.

### 2.2 Success Criteria
- [ ] Running `pnpm run bundle` in `/Users/gregoryiteen/github/openwiki` generates a functional standalone bundle.
- [ ] Running `node vendor/openwiki.mjs --help` inside `tr-plugin-openwiki` displays the complete OpenWiki help menu with zero errors.
- [ ] Running `total-recall openwiki refresh` identifies the bundled generator (`via: bundled plugin generator`) and succeeds.
- [ ] No network requests or `npx` commands are dispatched during documentation refreshes.
- [ ] All unit and integration tests in `tr-plugin-openwiki/test/` pass (100% pass rate).
- [ ] Scaffold integrity checks pass with updated `scripts/scaffold-plugins.json`.

---

## 3. Scope & Non-Goals

### 3.1 In-Scope
- Fork repo maintenance in `/Users/gregoryiteen/github/openwiki`.
- Bundling pipeline with esbuild and `node:sqlite` polyfill for SQLite checkpointing.
- Vendoring the bundle into `tr-plugin-openwiki/vendor/openwiki.mjs`.
- Updating generator resolution logic in `src/refresh.mjs`.
- Manifest and dependencies update in `tr-plugin-openwiki/package.json`.
- Synchronization to Total Recall scaffold and global brain.

### 3.2 Non-Goals
- Modifying OpenWiki's internal LLM prompt templates or graph structure.
- Publishing to the public npm registry under an external namespace (the bundle is packaged directly in the plugin).
- Pushing to remote repositories until explicitly authorized by Greg.
