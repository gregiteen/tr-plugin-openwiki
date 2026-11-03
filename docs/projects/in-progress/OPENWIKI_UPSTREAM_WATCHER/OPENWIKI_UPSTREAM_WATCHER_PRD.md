# OPENWIKI_UPSTREAM_WATCHER — Product Requirements Document

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02

---

## 1. Problem Statement

OpenWiki serves as the core documentation engine across registered Total Recall projects. When upstream maintainers release new versions of the `openwiki` package on GitHub and npm, local installations remain unaware. Projects continue using older generation binaries and miss critical fixes, including token limits and parsing corrections.

---

## 2. Goals and Success Criteria

1. **Upstream Release Surveillance**:
   - Query the npm registry and GitHub release endpoints periodically without leaking credentials.
   - Detect version increments with strict semantic version parsing.
2. **Operator Announcement**:
   - Dispatch structured announcements via the Total Recall alert dispatcher.
   - Record version history within persistent plugin state.
3. **Automated Fleet Propagation**:
   - Update the default generator target version dynamically.
   - Trigger documentation regeneration across all registered projects carrying active documentation hubs.
   - Ingest updated documentation into the canonical knowledge graph.
4. **Daemon Integration**:
   - Declare scheduled background execution within `plugin.json`.
   - Support manual invocation through `total-recall openwiki watch` and `total-recall openwiki propagate`.
5. **Quality Standards**:
   - Retain 100% test pass rate with zero warnings in validator audits.
   - Maintain strict adherence to stylistic rules and token constraints.

---

## 3. User Experience and CLI Surface

### CLI Invocations
- `total-recall openwiki watch [--check-only] [--announce] [--propagate] [--json]`: Checks upstream status, announces detected increments, and optionally starts fleet propagation.
- `total-recall openwiki propagate [--force] [--dry-run] [--repo <name>] [--json]`: Executes documentation regeneration across registered user repositories using the updated generator.
- `total-recall openwiki status [--json]`: Displays upstream release details alongside local subcommands.

### Visual Card Surface
- Displays current upstream release state alongside local documentation statistics.
- Provides accessible quick action triggers for manual verification.
