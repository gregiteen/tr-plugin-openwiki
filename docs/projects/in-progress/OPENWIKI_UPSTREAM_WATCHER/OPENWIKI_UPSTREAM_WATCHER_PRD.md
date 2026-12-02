# OPENWIKI_UPSTREAM_WATCHER — Product Requirements Document

## Repository planner completion

The planner and page workers have bounded exploration and must complete through the existing validated submission actions. A routine refresh of an existing wiki may schedule affected pages within its current outline. It may not create, move, or delete pages. An unsuccessful attempt must preserve the previous successful generation receipt.

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02

---

Before watcher acceptance, prove detection, persisted observation, announcement and propagation as separate outcomes. Failed alert delivery or failed repos must be visible in the result and exit status. Keep announcements on an authorized destination.

## 1. Problem Statement

FLEET-01 requires nonzero watcher status for upstream, alert-owner or propagation failure, with separate receipts retained. An announcement record requires explicit accepted owner results. A failed, incomplete or partial propagation must retain the previous successfully recorded version/time. Check-only must suppress announcement and propagation even when conflicting action flags are supplied.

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

## AUTO-REFRESH-01 — Auto-refresh succeeds and runs on every node

Auto-refresh succeeds for every registered repository with a wiki, records the generated commit and time, treats non-git personal brains separately, and runs on every node that holds repositories.
## AUTO-REFRESH-01
Read local task events and available complete generator output through the owner CLI. Keep failure diagnostics distinct from non-git skips. Retain complete redacted output for future refresh attempts. Return nonzero status for failed or partial generation. One repository failure must not stop other results. Record the source commit and completion time per repository only after successful generation. Preserve that receipt after failed or interrupted attempts. Expose unknown legacy generation commits as unknown. Force must not generate a non-git personal brain. Tests use disposable state and injected boundaries. Run the full package suite before ticking this item.
Resume an incomplete init with `--init`, even if it has written Markdown pages. Keep `.run.json` when it has not yet written pages. Do not treat planning or provider failures as successful generation.

## REFRESH-COST-01 — Scheduled refresh spends only on runs that can finish

The scheduled refresh runs only on a node an operator selects. An incomplete generation is retried at most once per refresh interval (6 hours), timed from the start of the last attempt. A refresh never starts a generation that cannot finish before the scheduled task's own time limit. A provider credit refusal (402) stops the remaining queue in that run with one explicit error.

## REFRESH-COST-02 — Refresh on a schedule, from real changes, with a chosen model

Documentation refreshes run only from the scheduled task on one operator-selected node, once a night per repository; commits and session starts never start one. Version pins, lockfiles, generated instruction files and copied skill folders are outside the wiki: each refresh keeps a managed default block in the repository's `.openwikiignore` (never ignoring a path an existing Claim cites), and staleness ignores commits that touch only those paths. At most two repositories refresh at once. The model comes only from operator configuration; with none configured, a refresh stops with an explicit error and spends nothing.

## REFRESH-COST-03 — Wikis only for the operator's own repositories

- The operator keeps an exclude list of repository roots. The refresh, `propagate` and `generate` never touch those roots.
- The refresh only updates finished wikis. It never creates a wiki or finishes an interrupted creation, even with `--force`. Only an explicit `openwiki generate` creates one.
- `openwiki exclude [<name|path>...] [--remove] [--json]` lists, adds and removes entries. `config reset` keeps the list.
- The refresh report shows excluded repositories and repositories without a finished wiki separately from due ones.

### Nov. 17 automation incident

Schedule release announcements on one operator-selected mesh node. Keep refresh placement independently configurable.

## REFRESH-JOBS-01 — Wikis are written by Metaharness jobs (2026-11-29)

- The model comes from the ai-models profile `openwiki/wiki` (primary, then fallbacks), each checked with `ai-models validate` for its harness (openai → codex, anthropic → claude). No model, provider or key lives in OpenWiki.
- `refresh --apply` / `auto-refresh` collect finished jobs, then start one background `meta-harness dispatch` per due wiki, at most `--concurrency` (default 2) running at once. The run returns in seconds and never needs the scheduler's 10 minutes.
- A job's result is accepted only if every changed file is under `openwiki/`, every page has front matter with `title` and `description`, and an update deletes no page. Accepted pages are restored into the checkout, the markers `.last-update.json`, `.generation.json`, `.refresh-attempt.json` are written, `.run.json` is cleared, exactly those paths are committed (other uncommitted work stays as it was) and the job branch is deleted. An update job that changes nothing makes the wiki current.
- A rejected or failed job leaves the checkout untouched, keeps its branch, records the cause and fails the run. A job waiting on quota is cancelled in the Metaharness queue; the next night selects it again.
- `generate --repo <name>` starts the same job in init mode; the next refresh collects it.
- Removed: the bundled generator, `token`, provider config keys, `secrets`, the upstream watcher and its task, and their UI chunks and tests.

## REFRESH-BREAKER-01
- A job Metaharness refused before launch (`launchPrevented`: circuit breaker, quota) is collected as not started: it is not an attempt, holds nothing, and the wiki can start again in the same run.
- Before starting jobs the run reads `meta-harness alerts check --dry-run --json`. With the breaker tripped it starts nothing and says why; otherwise it starts at most `floor((maxHourlyTokenBurn − tokens1h) / 3M)` jobs within the concurrency limit. A deferral for budget is not a failed run.

## REFRESH-REVIEW-01

With a recorded generation commit, review all changed source through the pinned job revision and the wiki pages and claims affected by those changes. Require a complete name-status inventory, bounded diff and source reads, and adherence to the OpenWiki ignore scope. With no recorded generation commit, check every existing page and its claims against pinned source. Verify each changed claim and citation and check affected wiki links and reachability before summarizing. Report any actual incomplete review in scope. Keep init, runner policy, the 3M update cap and existing acceptance checks.
