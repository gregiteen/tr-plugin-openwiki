---
type: integration
title: Mesh Vaults Integration  
description: Implements multi-vault discovery and mesh network integration for OpenWiki, enabling distributed knowledge sharing across local repositories and live peers.
tags: [knowledge-sharing, vaults, mesh-networks]
verified:
  - by: openwiki/0.7.3
    at: 2026-11-09T23:36:22.965Z
sources:
  - id: openwiki-source-1cfb94e31884d0b7878011ae
    resource: repo://src/mesh-vaults.mjs
generated: { by: "openwiki/0.7.3", at: "2026-11-09T23:36:22.965Z" }
---

# Mesh Vaults Integration

The Mesh Vaults integration enables OpenWiki to operate across multiple vaults and peer devices by:

1. Discovering **local vaults** - including the global vault and project-specific repositories
2. Connecting to **live mesh peers** through the Total Recall Mesh plugin

## Key Responsibilities

- **Vault Discovery** ([repo://src/mesh-vaults.mjs#L14-L62]):  
  Locates all active vaults on the current machine, including:
  - Global memory vault (stored in `~/.agent/skills/total-recall/memory-vault`)
  - Project-specific vaults (located in each project's `.agent/skills/total-recall/memory-vault`)
  - OpenWiki directories within project repositories

- **Mesh Network Integration** ([repo://src/mesh-vaults.mjs#L64-L91]):  
  Dynamically queries the Total Recall Mesh plugin to discover live peers, with:
  - Zero hardcoded hostnames or IP addresses
  - Automatic peer discovery through the mesh plugin
  - Timely status updates (6-second timeout)

## Implementation Details

The integration uses Node.js core modules (`fs`, `os`, `path`, `child_process`) for file system operations and command execution. It:

1. Processes project registries to locate repositories ([repo://src/mesh-vaults.mjs#L41-L54])
2. Executes the Total Recall CLI (`total-recall mesh status`) to obtain peer information ([repo://src/mesh-vaults.mjs#L66-L71])
3. Normalizes mesh node data into a consistent format ([repo://src/mesh-vaults.mjs#L80-L88])

## Related Components

- [Core Components](../architecture/core-components.md): Provides fundamental infrastructure for vault and mesh operations
- [Quickstart](../quickstart.md): Shows how to configure and use mesh vaults in practice

```mermaid
graph LR
    GLOB[Global Vault] -->|Discovers| MESH[Mesh Network]
    PROJ[Project Vaults] --> MESH
    MESH -->|Shares| PEER1[Peer 1]
    MESH -->|Shares| PEER2[Peer 2]
```

This diagram illustrates how local vaults connect to peers through the mesh network.
