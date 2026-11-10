---
type: workflow
title: Documentation Generation
description: Detailed workflow for generating and updating documentation in OpenWiki, including CLI commands and configuration.
tags: [documentation, workflow, cli]
verified:
  - by: openwiki/0.7.3
    at: 2026-11-09T21:19:30.784Z
sources:
  - id: openwiki-source-6e6e0516c7e2cc93dd718b69
    resource: repo://cli.mjs
  - id: openwiki-source-6477109f661a55d3a81e9d89
    resource: repo://src/generate.mjs
  - id: openwiki-source-f4d77d09b7f63148d1a8942e
    resource: repo://src/refresh.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-09T21:19:30.784Z" }
---

# Documentation Generation

OpenWiki provides a comprehensive workflow for generating and updating documentation across repositories. This page details the CLI commands, configuration options, and underlying mechanisms for documentation generation.

## CLI Commands

The primary interface for documentation generation is through the `total-recall openwiki` CLI. Key subcommands include:

### `generate`

Targeted on-demand generation for a specific repository:
```bash
total-recall openwiki generate [--repo <name>] [--force] [--dry-run] [--node <node>] [--json]
```

- Uses the bundled generator (`vendor/openwiki.mjs`) or falls back to `npx openwiki`
- Supports remote execution via mesh nodes
- Writes output to `openwiki/` directory in target repository

### `refresh`

Fleet-wide refresh of stale documentation:
```bash
total-recall openwiki refresh [--repo <name>] [--apply] [--force] [--json]
```

- Reports which projects' generated pages are stale
- `--apply` performs actual regeneration (writes to `openwiki/` only)
- Uses git history to determine staleness (commits since last generation)

### `auto-refresh`

Automated daemon trigger for regeneration:
```bash
total-recall openwiki auto-refresh [--repo <name>] [--force] [--json]
```

- Equivalent to `refresh --apply` with optimized defaults
- Designed for scheduled/cron execution

## Generation Process

The documentation generation workflow:

1. **Project Selection**:
   - Reads from project registry (`~/.agent/skills/total-recall/config/project-registry.json`)
   - Can be filtered by `--repo` parameter

2. **Staleness Check**:
   - Compares git history (commits since last generation)
   - Checks for incomplete/interrupted generations
   - Respects minimum refresh interval (default: 6 hours)

3. **Credential Resolution**:
   - Requires API key for model provider (OpenRouter/Google)
   - Resolved via `total-recall auth secret get`

4. **Generator Execution**:
   - Runs in `--init` mode for new projects
   - Runs in `--update` mode for existing documentation
   - Writes state to `.run.json`, `.last-update.json`

5. **Result Verification**:
   - Validates pages were actually rewritten
   - Records generation metadata in `.generation.json`
   - Handles partial/interrupted runs gracefully

## Configuration

Key configuration options (set via `total-recall openwiki config`):

```bash
total-recall openwiki config set provider openrouter  # or 'google'
total-recall openwiki config set model deepseek/deepseek-chat
total-recall openwiki config set timeout_ms 300000
```

## Implementation Details

### Generator Resolution

The system attempts to locate the generator in this order:
1. Bundled plugin generator (`vendor/openwiki.mjs`)
2. Local `node_modules/.bin/openwiki`
3. System PATH
4. npx cache
5. Network fetch via `npx openwiki@version`

### State Tracking

- `.last-update.json`: Timestamp of last generation attempt
- `.generation.json`: Commit hash and timestamp of successful generation
- `.run.json`: Current generation state (phase, mode)
- `.refresh-attempt.json`: Detailed logs of refresh operation

### Error Handling

- Failed generations preserve last known good state
- Interrupted runs can be resumed
- Detailed error diagnostics available in log files

## Related Pages

<!-- openwiki: broken internal link [../architecture/core-systems.md] file "../architecture/core-systems.md" does not exist. Fix the href or restore the target, then delete this comment. -->
- [Core Systems](../architecture/core-systems.md)
- [Quick Start](../quickstart.md)
