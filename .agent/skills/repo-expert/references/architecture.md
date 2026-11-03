---
name: repo-expert
description: >-
  Use this skill when you need to understand codebase architecture, file
  structure, and runtime topology. MANDATORY: You MUST read the full SKILL.md
  file before executing.
repo_scoped: true
repository_id: "tr-plugin-openwiki"
generated_at: 2026-10-26T01:59:03.636Z
generated_from: tr-plugin-openwiki
---

# tr-plugin-openwiki — Codebase Architecture

> Multi-repo knowledge graph and documentation wiki engine for Total Recall

> **Auto-generated** by `npx total-recall skill generate-expert`. Regenerate anytime to stay current.

## Stack

- **Languages**: Markdown (16 files), JavaScript (9 files)
- **Module system**: module
- **Package manager**: npm

## Directory Structure

```
docs/
  projects/
    in-progress/  (1 items)
src/  (2 items)
templates/
  openwiki/  (6 items)
test/  (4 items)
ui/  (3 items)
```

## Agent Skills

- **project-management**: Manage five-file project docs, trackers, GitHub issues and reviews.
- **total-recall**: Operate Total Recall memory, instructions, plugin discovery and runtime; route auth/secrets, OpenWiki, CRM and mesh work to their owning plugins.

## Config Files

- **package.json scripts**: test
- .env.example
- AGENTS.md
- CLAUDE.md
- INSTRUCTIONS.md
