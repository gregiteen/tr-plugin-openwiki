# OPENWIKI_UPSTREAM_WATCHER — Audit

## Repository planner completion

GENERATION-PLAN-01. The scheduled DeepSeek planner repeatedly explored the repository and stopped before recording a plan. A live traced run made 23 model calls and left the run in `planning`. Doubling the output limit produced the same failure. A single direct provider probe successfully called `submit_plan`.

With bounded planning the same model submitted a queue for all four existing pages and 13 proposed additions. The run timed out before any page job completed. The native update prompt permits a structural redesign, which is unnecessary for a routine refresh.

> **Project Prefix**: `OPENWIKI_UPSTREAM_WATCHER`
> **Kanban State**: In Progress
> **Author**: Antigravity
> **Date**: 2026-11-02
> **Audit Status**: Complete
> **Audited commit**: 56ad946 (plus working-tree changes; historical baseline 6fefe14)

---

## 1. Scope and Method

**November 5 capability check.** Compared `plugin.json`, `cli.mjs:440–492`, `src/upstream-watcher.mjs:209–255` and the watcher tests with the documented workflow.

**Runtime surface:** `watch` (scheduled every four hours) can update state, send an operator announcement, and optionally propagate. `propagate` operates on selected registered repos. Check-only still observes and persists upstream state; dry-run/selected-node proofs must be explicit.

**Data and state:** Watcher version and announcement receipts are file-backed. Updating a release observation is separate from sending an alert and verifying wiki generation.

**Integrations / security and privacy:** The watcher reads npm package metadata and [GitHub latest release](https://docs.github.com/en/rest/releases/releases#get-the-latest-release), checked November 5. Alerts dispatch through the owning plugin. Retain destination and permission controls and redact any provider credentials.

**Quality baseline:** Isolated `node --test test/upstream-watcher.test.mjs` passed 6/6 using injected transports/dispatcher and disposable state. No alert was sent or fleet propagation run.

**Standing-rule conflicts / debt and dead code:** `announceNewVersion` ignores dispatcher throws and child exit status and saves a success receipt anyway. The CLI exit follows only the upstream probe; failed announcement/propagation can be reported under `ok: true`.

**Deploy and operations / content and product fit:** Record selected scheduler node, allowed destinations, bounded status and actual receipts. The card must distinguish an observed release from a delivered notification or completed propagation.

**Findings register:**

| ID | Priority | Evidence and disposition |
| --- | --- | --- |
| A-001 | P1 | `src/upstream-watcher.mjs:223–253`: close false success for failed alerts before updating receipts. |
| A-002 | P1 | `cli.mjs:441–491`: surface partial or failed propagation in JSON and exit status. |
| A-003 | P0 | REFRESH-STALL-01. The nightly `auto-refresh` has refreshed nothing since 2026-11-18 and reports success. Its budget is the task `timeout_ms` (600000, `plugin.json` tasks) minus 60 s = 540 s (`cli.mjs:678-685`); it starts a wiki only if the per-wiki `timeout_ms` fits (`cli.mjs:146-161`). The global config raised that to 900000 on 2026-11-18 13:15, so every due repository is `deferred` and the run exits 0 (`cli.mjs:200-203` counts only failed and partial). Mac mini task record: last run 2026-11-29T12:21Z, `success`. `openwiki refresh` (report): 43 due, 12 without a wiki. The cloud copy has failed since 2026-11-14; the MacBook copy never ran | Fix: a run with due work that starts nothing exits 1 and names the cause; a per-wiki timeout longer than the run budget is refused before dispatch; the task's `timeout_ms` fits one generation |
| A-004 | P0 | The same 2026-11-18 edit set the global config to provider `claude-plan`, model `sonnet`. No released code supports `claude-plan`: installed 0.4.2 allows `openrouter`, `google`, `custom`, and `resolveKey` falls through to OpenRouter keys, so the first generation would ask OpenRouter for a model named `sonnet`. The uncommitted 0.4.2 work in this checkout rejects `claude-plan` ("requires a permission-contained harness integration") and adds a paid `anthropic` API-key provider | Needs Greg: which provider pays for generation (OpenRouter cheap model as configured 2026-11-14, Anthropic API key, or Claude plan usage through a harness) |
| A-005 | P1 | Wikis stay thin. Pages are planned once (7 to 16 per repository regardless of size: total-recall 780 source files, 11 pages; gro-crm 1,539, 16), and commit `c7b5763` (2026-11-18) keeps every refresh inside the existing outline, so modules with no page never get one. The nightly refresh never creates a wiki for the 12 repositories without one. `max_tokens` is 4096 | Plan after A-003 and A-004: coverage pass that adds pages for unreferenced source areas, and first generation for repositories without a wiki |

**Impact on the requested change / decisions:** Keep the watcher and card. Complete owner CLI and receipt verification on a permitted scratch node/target; do not infer a live send from the test fixture.

- **Request being audited:** Watch the open-source repository of OpenWiki (`langchain-ai/openwiki`), announce new upstream releases via operator alerts, and propagate documentation generation updates across all registered user repositories.
- **Repositories and paths in scope:**
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/src/` (`upstream-watcher.mjs`, `refresh.mjs`, `bootstrap.mjs`, `ingest.mjs`)
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/capability/` (`index.mjs`, `BRICK.md`)
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/ui/` (`card.js`, `DESIGN.md`)
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/cli.mjs`
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/plugin.json`
  - `/Users/gregoryiteen/github/tr-plugin-openwiki/test/`
- **Out of scope:** Modifying external repositories or pushing commits to remote git endpoints without operator instruction.
- **Audit method:** Upstream API inspection, static code analysis, CLI contract evaluation, and test suite execution.

---

## 2. Inventory and Current Baseline

### FLEET-01 owner implementation audit — 2026-11-05

The alert owner emits an array of per-channel receipts; `accepted` means submission accepted, while `failed`, `stub`, `suppressed`, `duplicate` and `dry-run` do not prove a new accepted submission. The watcher ignores both dispatcher throws and child status, then records `announced: true`. `watchCommand` aggregates only upstream status. `propagateUpdates` additionally counts `partial` as updated and advances `currentRecordedVersion` even after failures. Repair these owner paths and exercise their real CLI JSON/exit contract with injected test transports and disposable state, without actual alerts or provider calls. Keep selected-node execution and provider output/readback open.

| Component | Path | Status | Finding |
|---|---|---|---|
| Refresh Subsystem | `src/refresh.mjs` | Functional | Hardcodes legacy version `openwiki@0.7.2` |
| Upstream Watcher | `src/upstream-watcher.mjs` | Absent | Upstream release monitoring does not exist |
| CLI Router | `cli.mjs` | Functional | Lacks `watch` and `propagate` subcommands |
| Manifest Definition | `plugin.json` | Valid | Lacks background task and new subcommands |
| Standalone Capability | `capability/index.mjs` | Valid | Needs version comparison and propagation primitives |
| Component Card Face | `ui/card.js` | Compliant | Displays hubs but lacks upstream release indicator |

---

## 3. Findings

### F-001: Pinned Legacy Generator Version
`src/refresh.mjs` currently resolves network execution using `openwiki@0.7.2`. Upstream release `v0.7.3` published on November 2, 2026 delivers critical streaming fixes and recursion limit safeguards. The generator resolution must dynamically track and adopt the verified latest upstream release.

### F-002: Missing Upstream Watcher and Alert Dispatcher
The plugin does not query either the GitHub API or the npm registry for new releases. Upstream changes remain silent until an operator inspects the external repository manually.

### F-003: Lacking Propagation Workflow Across Registered User Repositories
The current refresh mechanism evaluates staleness against source code commit history, but does not trigger automatic fleet documentation regeneration when the underlying generator engine updates.

### F-004: Missing Manifest Background Task
The plugin manifest does not declare a scheduled background task for periodic upstream release surveillance. Total Recall daemon task execution requires a formal entry in `plugin.json`.

## AUTO-REFRESH-01 — Auto-refresh succeeds and runs on every node (2026-11-09)

F16: auto-refresh failed on the Mac mini (2026-11-09 19:03, exit 1, alert sent); total-recall's wiki was last generated 2026-11-05 with 29 commits since; cloud and MacBook have no run or slot. The failure tail shows only three skipped personal brains, not the cause.
## AUTO-REFRESH-01 — Local failure audit (2026-11-09)
The operator limits this repair to this checkout. Metaharness owns commit and push. No live generation, sends, credential changes or installs are authorized.
All five plan files were read before changes. AUTO-REFRESH-01 was absent from this revision. This section records the requested item without changing other work.
`automations show plugin-tasks:5c49b6f3515142ff0b12 --local` reports exit 1 at 2026-11-09T20:31:37.106Z. The daemon log at `~/.agent/skills/total-recall/logs/system-2026-11-09.jsonl:22880` shows only skipped personal brains. The Automations scheduler retains only 2,000 output characters in task events. The generator subprocess output is discarded by the refresh driver. A skipped brain does not explain the failure.
The report lists 69 registered entries, seven due repositories and 14 skipped entries. Interrupted markers remain in due repositories. The driver compares timestamps, omits generation commit, treats signal termination as exit zero in its asynchronous path, and does not include partial results in failure status.
Read-only diagnostics must expose retained task events and complete available generator logs before a cause is claimed. New runs must retain output separately from the bounded task summary. Non-git directories must remain outside repository generation, including forced runs.
Official references checked on 2026-11-09: [OpenWiki resume and modes](https://github.com/langchain-ai/openwiki#run-openwiki-directly), [Git revision ranges](https://git-scm.com/docs/git-rev-list), and [Node child processes](https://nodejs.org/api/child_process.html). The former OpenWiki operations page returned 404; the current README documents resume. The bundled generator's `--help` confirms `--init`, `--update`, and `-p`. Rerunning the same command resumes the saved queue. A signal gives a null exit code. A timestamp alone does not identify the source commit.
### Failure evidence and cause
The owner diagnostics command reads task events through `listVfsEvents`. Event `2026-11-09T20:31:37.106Z`, slot `2026-11-09T13:30`, has exit 1, `timed_out: false`, and duration 88,011 ms. Its complete retained tail contains these distinct errors:
- Four repositories: `An interrupted OpenWiki init run already exists. Resume that run before starting update.`
- Two repositories: `Repository planning worker exited without submit_plan.`
- Provider metadata: `context_length_exceeded`.
The driver selected update whenever a Markdown page existed. A partial initialization had already written a page, so each later refresh selected the wrong command. The driver also deleted `.run.json` when no page existed. The repair selects the saved init mode and preserves its queue in both cases.
No legacy complete generator log exists at any of the 69 registered paths. The task event retained only its last 2,000 characters. Earlier events confirm this was a repeated init/update mismatch. The exact provider request and full planning transcript are unavailable. No paid rerun was authorized, so those separate errors are recorded without claiming a live repair.
| Repository | Last generation attempt (UTC) | Successful generation commit/time |
| --- | --- | --- |
| total-recall | 2026-11-05T14:30:57.261Z | Unknown; interrupted marker |
| tr-plugin-dsh | 2026-11-04T20:35:33.867Z | Unknown; interrupted init |
| tr-plugin-embeddings | 2026-11-04T21:00:46.219Z | Unknown; interrupted init |
| tr-plugin-image-generator | 2026-11-05T01:00:15.397Z | Unknown; interrupted init |
| tr-plugin-marketing | 2026-11-04T22:34:02.858Z | Unknown; interrupted init |
| tr-plugin-skill-manager | 2026-11-08T04:01:33.887Z | Unknown; no owner receipt |
| tr-plugin-user-automations | 2026-11-08T05:03:05.024Z | Unknown; no owner receipt |
These values come from `total-recall openwiki refresh --json`. They are attempt times, not proof of completed generation. New successful runs record `{commit, completedAt}` in each repository's `.generation.json`. Fixtures verify that interrupted and failed runs retain the prior receipt.

### Refresh prompts sized by uncapped changed-path windows (2026-11-09)

The cause of the "provider context limits" failures recorded by AUTO-REFRESH-01 is now known. The total-recall refresh after commit 2aec1b07 failed with OpenRouter 402 (no credits) on a planner request of 529,108 bytes (523,345 message characters, two messages). The headless planner prompt lists every changed path for each page update window, with no cap (`YCh` in vendor/openwiki.mjs; only the MCP `openwiki_begin` result caps at 200 paths). total-recall had four windows of about 1,700 paths each (512 KB), mostly deleted internal plans (`docs/projects/`) and generated skill copies (`.agent/`, `scaffold/.agent/`). Changed paths are filtered through `.openwikiignore` (`_ti`), and total-recall had none. Measured across all 58 repositories with a wiki: total-recall was the only one over 10 KB.
- Fixed in total-recall: `.openwikiignore` for `docs/projects/` and `.agent/`; the four windows drop to about 126 KB together, and to one window after the next successful refresh. `scaffold/.agent/` stays in scope: existing claims cite the bundled plugins there, and ignoring it failed the refresh with "Evidence path is excluded by .openwikiignore".
- Open (REFRESH-BUDGET-01): the headless driver sends the planner prompt with no size check. A refresh must measure its update windows before it starts the generator and stop with an explicit error naming the window sizes when they exceed a budget, instead of spending provider credit.

## REFRESH-COST-01 — Auto-refresh retried interrupted runs every 30 minutes (2026-11-13)

Measured with the OpenRouter management key (`/api/v1/activity` per key hash, `/api/v1/credits`). The shared `OPENROUTER_API_KEY` spent $0.92 on 2026-11-11, $6.93 on 2026-11-12 (2,816 `deepseek/deepseek-chat` requests at about 8K input tokens) and about $3 more by 02:33 UTC on 2026-11-13; the account balance reached -$0.23. No Claude or Opus model appears on any key. The Jobs key spent $1.07 on 2026-11-12 (DeepSeek V4.1 Flash and Jev).

Cause, from source and the live report:
- `auto-refresh` was scheduled every 30 minutes on every node (only the Mac mini runs it in practice).
- `isDue` returned `resume incomplete generation` before the recent-run check, so an interrupted run was due on every slot. Ten repositories were in that state on 2026-11-13.
- The runner kills the task at 600 s while the apply loop starts generations eight at a time, each allowed `timeout_ms` (300 s), and starts new ones until the queue is empty. Generations still running at 600 s die, are marked interrupted, and start over 30 minutes later. They never finish, so the spend repeats.
- A 402 from the provider does not stop the queue; every remaining repository makes its own failing attempt.
- A killed process never reaches `finishRefresh`, so no attempt time is recorded for a backoff to read.

Reversible stop applied 2026-11-13T22:59Z: the task's placement is `selected-node` with no node selected, so it is idle everywhere (`automations list --local` reports `unplaced`).

## REFRESH-COST-02 — The fleet setup departs from OpenWiki's documented use (2026-11-14)

Read 2026-11-14: the OpenWiki README (github.com/langchain-ai/openwiki). It recommends a scheduled job that opens a docs PR; `--update` covers repository changes since the last successful run plus stale Claims; clean updates skip model work; `.openwikiignore` is a gitignore-style read boundary; page concurrency is `OPENWIKI_PAGE_CONCURRENCY` (default 1, 1–8; start at 2–4); the model is `OPENWIKI_MODEL_ID` or `--modelId` (the bundled 0.7.3 build accepts both).

Measured locally:
- Commits: 41 of 61 repositories committed in the week to 2026-11-14, in bursts after Total Recall releases (39 on 11-07, 36 on 11-12). Agent sessions committed version pins, regenerated instruction files (`CLAUDE.md`, `AGENTS.md`, `INSTRUCTIONS.md`, `.cursorrules`, `.cursor/rules/total-recall.mdc`, …), copied skill folders and wiki pages.
- Trigger: the git plugin's `commit-memory` guard starts `openwiki refresh --repo <cwd> --apply` after every commit on the default branch, in addition to the 30-minute task and portfolio-site's session-start hook.
- Ignore files: 1 of 61 repositories with `openwiki/` has `.openwikiignore`, so pins and generated instruction files count as repository changes.
- Claims: evidence versions are whole-file hashes (`repo-file-v1:sha256:…`). portfolio-site has 9 claims citing `package.json`; a pin bump makes them stale and forces their pages to be re-verified. The 2026-11-13 refresh of portfolio-site worked on 6 of 10 pages; three changed only their `verified.at` date.
- Model: code hardcodes `deepseek/deepseek-chat` ($0.257/M in, $1.029/M out on 2026-11-14), although this project's earlier PRD (OPENWIKI_CONFIG_AND_CHEAP_MODEL_ROUTING) specified `deepseek/deepseek-v4.1-flash` ($0.051/M in, $0.203/M out). No config file exists on the Mac mini.
- Concurrency: the plugin dispatches 8 repositories at once; it leaves page concurrency at OpenWiki's default of 1.

## REFRESH-COST-03 — Wikis on repositories that are not the operator's code (2026-11-14)

The refresh treats every entry in the Total Recall project registry as a repository to document. Registration only means the repository has a brain. On 2026-11-12 an agent answered "UNREGISTERED REPOS HUH?" by running `brain register` on every unregistered folder under `~/github`, including two upstream clones and two backups. The 30-minute refresh then wrote wikis for them that night. Earlier registrations had already added forks and another upstream clone.

| Repository | What it is | Wiki before this fix |
|---|---|---|
| hermes-agent | upstream clone (NousResearch), Hermes's dev checkout | interrupted creation, due to be created again |
| pi | upstream clone (earendil-works) | 9 pages, 2026-11-13 |
| deepseek-harness | deepseek-ai origin; 22 of 22,436 commits are the operator's | 10 pages |
| documenso, headscale, opencode, openwiki | operator's forks; 1–11 operator commits on top of 193–4,398 upstream | 2–30 pages each |
| ssss.pre-rewrite.bak, total-recall.pre-rewrite.bak | frozen backups | 19 and 11 pages |
| tr-plugin-test-scaffold-probe | test scaffold with a placeholder remote | 2 pages |

Registration also wrote `AGENTS.md`, `.gitignore`, `INSTRUCTIONS.md` and `.agent/` into the hermes-agent and pi clones, uncommitted. There were two more ways to get a wiki: the refresh created one for any registered project without pages, and `generate` documented the current folder when given no `--repo`.

### Nov. 17 automation incident

The same upstream release was announced successfully on the Mac mini. On the cloud, a transport failure left the same event pending reconciliation. The watcher is scheduled independently on every node.

### A-006 — Generation cannot run inside the scheduler, and the generator carries provider debt (2026-11-29)

- The task host caps `auto-refresh` at 600 s (plugin contract); a wiki update takes longer, so the nightly run either deferred everything (A-003) or would be killed part-way.
- `vendor/openwiki.mjs` is a 17.6 MB bundle of the upstream generator that calls provider APIs itself, so it needs a stored API key (`resolveKey`, `token`, `secrets`, `provider`/`model`/`max_tokens` config). Greg ruled this out on 2026-11-29: model choice belongs to ai-models, execution to Metaharness on included Claude/Codex usage.
- `meta-harness dispatch` refused any timeout above 540 s even in the background (fixed in Metaharness MH-BACKGROUND-LENGTH: local background jobs may run 90 minutes).
- A dispatched write job commits on its own branch `meta-harness/dispatch-<uuid>` from HEAD; nothing reaches the checkout unless OpenWiki brings it back.
- The upstream release watcher (`watch`, `propagate`, the `0 */4` task) exists only to rebuild the vendored generator; with the generator gone it has no purpose.

### A-007 — The nightly refresh stalls behind the Metaharness circuit breaker (2026-11-30)

The 2026-11-30 05:20 run exited 1: Metaharness refused the `ssss` and `total-recall` jobs at launch (`failureKind: circuit-breaker`, 25.2M background tokens in the hour against 15M), and jobs started at 12:21Z for tr-plugin-auth and tr-plugin-code-quality were refused the same way within a second. Each refusal was collected as a failed attempt, so `lastAttemptStart` held the wiki for 6 hours, and the run kept launching while the breaker was open. 38 wikis stayed due. Update jobs can use up to 3M tokens each (UPDATE_JOB_MAX_TOKENS, Codex 2026-11-30, uncommitted).

## REFRESH-REVIEW-01 — Refresh review scope (2026-12-02)

- **Observed.** Mac mini Automations record `plugin-tasks:5c49b6f3515142ff0b12` collected `mx4tohdl-eb47e512` at 01:20 after it exceeded the 3M cap (3,039,989 input tokens and 12,268 output). At 02:20, `mx5v00mf-a95cb904` and `mx5v01ia-88396c17` failed the goal check for inaccurate or unverified file and line citations. One used truncated diff output and omitted cited files outside the OpenWiki ignore list. The gate accepted neither result. The same slot launched `mx5x3ewk-4167473d`, whose terminal goal check also demanded review of unrelated, untouched pages. The reviewed report showed no later successful slot.
- **Read-only reproduction on the exact receipt ranges.** The table gives lines and bytes for the path inventory and full diff, respectively.

  | Repository | Name-status | Full diff |
  | --- | ---: | ---: |
  | gro-crm | 39 lines / 1,326 bytes | 74,422 lines / 2,596,334 bytes |
  | chronosphere | 262 lines / 15,360 bytes | 71,374 lines / 2,907,565 bytes |
  | festech.live | 259 lines / 15,293 bytes | 92,262 lines / 5,606,453 bytes |

- **Prompt contribution.** At `d1fe7f2`, `buildJobPrompt` requests an unbounded diff and a completion summary without explicit evidence checks. Metaharness falls back to the task prompt as its goal. The receipts and reproduction support changing both instructions. They do not quantify how much of the token count the prompt caused. Git documents the name-status inventory and path-scoped comparison. [Git diff reference](https://git-scm.com/docs/git-diff)
- **Baseline and limits.** The owner reports `npm test` passed 101/101 on the Mac mini at baseline. Live validation of the repaired job remains release-gated.

### December 3 recurrence

Automations record `plugin-tasks:5c49b6f3515142ff0b12` exited 1 at the December 2 05:20 and December 3 01:20 local slots. Metaharness rejected all four collected jobs at the goal check. The latest pair (`mx63ijdp-1443a56c` and `mx63ik5v-5f99f29d`) left source claims and citations unverified. The linked Mac mini install still used `2b6fd869de69920b3f757cc86b1d55c32a0547b5`, whose update prompt starts from the full diff and does not supply a separate goal. On the latest receipt ranges, the complete name-status inventories were 42 lines (1,186 bytes) and 253 lines (14,996 bytes). The corresponding full diffs were 6,199 lines (255,390 bytes) and 66,171 lines (2,684,901 bytes). This read-only reproduction establishes the difference in review input size. The receipts establish the incomplete evidence checks. The two newly dispatched jobs later queued for included quota. That is a separate admission outcome.
