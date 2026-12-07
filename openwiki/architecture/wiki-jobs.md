---
title: Metaharness wiki jobs
description: OpenWiki routes wiki jobs through Metaharness and collects their validated results into the selected repository.
type: architecture
tags: [architecture, metaharness, generation, receipts]
---

# Metaharness wiki jobs

## Routing and prompts

`generate`, `refresh --apply`, and `auto-refresh` use `startJob` to submit a background job with the repository root and the configured per-job timeout. Metaharness chooses the harness and model. An update adds `--max-tokens 3000000`. Init jobs omit that flag. See [src/jobs.mjs](../../src/jobs.mjs), [src/generate.mjs](../../src/generate.mjs), and [routing tests](../../test/jobs.test.mjs).

```sh
total-recall meta-harness route "<wiki job prompt>" --execute --background \
  --cwd <repository-root> --timeout-ms <ms> --max-tokens 3000000 --json
```

The update prompt supplies the source HEAD and, when available, the previous generation commit and the Git range to inspect. It asks the writer to preserve existing pages and add a page for undocumented areas. Without a recorded commit, it asks the writer to compare every page with source. The init prompt requests `quickstart.md`, `index.md`, and pages for major areas. Both prompts restrict edits to `openwiki/`, reserve dot files for the plugin, and require source citations, relative links, reachable pages, and front matter with `title`, `description`, `type`, and `tags`. See [the job prompt](../../src/jobs.mjs).

## Job and generation markers

| Repository file | What OpenWiki reads or records |
| --- | --- |
| `openwiki/.refresh-started.json` | A successful submission records the start time, source commit, mode, job ID, and log path. Collection adds `collectedAt` and, for a prevented launch, `notStarted: true`. |
| `openwiki/.refresh-attempt.json` | Collection records the outcome, start and completion times, job and log, source and job commits, harness and model when reported, branch, accepted paths, and failure reason. |
| `openwiki/.last-update.json` | Successful collection records the completion time, mode, source HEAD, harness and model, and `status: "complete"`. Older records can supply the time-based staleness fallback. |
| `openwiki/.generation.json` | Successful collection records the source commit documented by the job and its completion time. Failed collection keeps the prior receipt. |
| `openwiki/.run.json` | Legacy run state still informs freshness and init detection. Successful collection removes the file. |

The collector checks the recorded log for a final JSON result with a Boolean `ok`. In the absence of a final result, a live PID means the job is running. A missing log or a stopped process without a result is a failed collection. For route results, collection reads the reported harness and uses the last attempt's observed model when available. See [job state and collection](../../src/jobs.mjs) and [staleness and retry state](../../src/refresh.mjs).

## Collection and acceptance

The collector compares the job commit with the source commit recorded at launch. It rejects changes outside `openwiki/`, ignores the five managed markers when bringing in job changes, and requires at least one changed Markdown page with leading `title` and `description` front matter. The acceptance code checks those two fields. Page types, tags, citations, and links are instructions in the job prompt. With rename detection disabled, an update that deletes or renames an existing Markdown page is rejected. An init needs `openwiki/quickstart.md` in the result or already in the checkout. See [commit acceptance](../../src/jobs.mjs) and its [tests](../../test/jobs.test.mjs).

OpenWiki checks for uncommitted changes to the affected paths before restoring them from the job commit. A rejected result stays on its job branch. On success, OpenWiki writes its own markers and commits the accepted paths and markers using `git commit --only` through Total Recall's Git command. It attempts to delete the accepted job branch locally and on `origin`. An unsuccessful local commit appears as `commitError` in the refresh report. See [collection and commit handling](../../src/jobs.mjs).

A successful update without a commit advances the freshness markers. An init without a commit is a failure. A failed route that reports `launchPrevented`, or whose reported attempts all have `launchPrevented`, is recorded as `not-started` and leaves the retry interval unchanged. If the failed result includes a queued copy, OpenWiki requests cancellation with `meta-harness usage-cancel`. See [collection outcomes](../../src/jobs.mjs) and the [scheduled refresh guide](../workflows/scheduled-refresh.md).
