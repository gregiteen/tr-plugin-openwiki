---
type: guide
title: Quickstart
description: A guide to getting started with OpenWiki, including essential commands and repository navigation.
tags: [getting-started, documentation, wiki]
sources:
  - id: openwiki-source-23775c3de52f3ab95a13cb8b
    resource: repo://README.md
generated: { by: "openwiki/0.7.3", at: "2026-11-04T22:32:15.625Z" }
verified:
  - by: openwiki/0.7.3
    at: 2026-11-05T08:30:17.980Z
---

# OpenWiki Quickstart Guide

## Overview

OpenWiki is a multi-repo knowledge graph and documentation wiki engine designed for Total Recall. It provides tools for bootstrapping documentation, managing wiki pages, and integrating with other repositories. This guide will help you navigate the key features and commands to get started quickly.

## Key Commands

### 1. Installing OpenWiki

To install OpenWiki as a plugin for your Total Recall workflow:

```bash
total-recall plugin install https://github.com/gregiteen/tr-plugin-openwiki.git
```

### 2. Bootstrapping Documentation

Use the following command to bootstrap documentation for your project:

```bash
total-recall openwiki bootstrap --brain /absolute/path/to/brain --project-root /absolute/path/to/repository --json
```

- `--brain`: Required. Specifies the brain directory.
- `--project-root`: Optional. Adds repository documentation.
- `--dry-run`: Reports planned pages without writing.

### 3. Listing Repository Pages

To view all repository pages managed by OpenWiki:

```bash
total-recall openwiki hubs --json
```

### 4. Sharing OpenWiki with Peers

Share the OpenWiki plugin with other Total Recall nodes over the mesh:

```bash
npx total-recall plugin share openwiki
```

Peers can install it with:

```bash
npx total-recall plugin install peer:<this-node>/openwiki
```

## Use Cases

### For Projects You Build and Ship

Add OpenWiki to your project by vendoring it:

```bash
total-recall plugin vendor https://github.com/gregiteen/tr-plugin-openwiki.git
```

This copies the plugin's source into `bricks/openwiki` and records it in `tr-bricks.json`.

### For Your Own Machines and Workflow

Install OpenWiki directly and use it with Total Recall:

```bash
total-recall plugin install https://github.com/gregiteen/tr-plugin-openwiki.git
```

Manage its credentials with `total-recall auth secret` and its skills with `total-recall skill`.

## Next Steps

- Explore the OpenWiki CLI options with `total-recall openwiki --help`.
- Refer to the [OpenWiki README](../README.md) for additional details.
