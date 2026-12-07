---
title: Mesh vaults integration
description: OpenWiki discovers documentation in the workspace and registered vaults and can run supported commands on mesh peers.
type: reference
tags: [knowledge-sharing, vaults, mesh]
---

# Mesh vaults integration

## Local scopes

```sh
total-recall openwiki hubs --json
total-recall openwiki hubs --all-vaults --json
total-recall openwiki search "<terms>" --all-vaults --json
```

The default scope reads the current workspace's `openwiki/` directory. `--all-vaults` adds each registered repository's `openwiki/` and the `openwiki-hubs` and `openwiki-articles` directories under the global vault at `~/.agent/skills/total-recall/memory-vault`. Discovery records the existence of project memory vaults, then scans project wikis and the two global categories for hub files. It avoids scanning the workspace wiki a second time when the registry includes it. See [src/mesh-vaults.mjs](../../src/mesh-vaults.mjs).

The `hubs` command scans top-level Markdown files. Search, graph, and lint scan nested directories too. Nested scans skip hidden directories and cap traversal at eight levels below the root, 256 directories, and 256 hubs per scan, with 512 KiB per file and 4 MiB total. See [src/mesh-vaults.mjs](../../src/mesh-vaults.mjs), [src/search.mjs](../../src/search.mjs), [src/graph.mjs](../../src/graph.mjs), and [src/lint.mjs](../../src/lint.mjs).

## Remote commands

```sh
total-recall openwiki hubs --node <mesh-hostname> --all-vaults --json
total-recall openwiki search "<terms>" --node <mesh-hostname> --limit 10 --json
```

`hubs`, `search`, `graph`, `lint`, and `generate` accept `--node`. Use `local` or `self` for local execution. The mesh helper discovers node metadata with `total-recall mesh status` and a 6-second timeout. It passes a shell-quoted OpenWiki command to `total-recall mesh exec` with a 25-second default timeout. It rejects a remote execution target that it recognizes as the local host. For `generate`, the remote command starts a background job, and later collection runs against the registered checkout on that node. See [src/mesh-vaults.mjs](../../src/mesh-vaults.mjs), [the CLI](../../cli.mjs), and [src/generate.mjs](../../src/generate.mjs).

[Task evidence](../architecture/core-components.md) is workspace-scoped. The `context` command takes a task and optional `--json`, with no mesh or all-vaults flag. See [src/context-provider.mjs](../../src/context-provider.mjs) and [the CLI context handler](../../cli.mjs).
