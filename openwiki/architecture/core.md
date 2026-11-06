---
type: architecture
title: Core Architecture  
description: High-level architecture and main components of OpenWiki, including bootstrapping, configuration, and context provider.
tags: [architecture, documentation, core]
verified:
  - by: openwiki/0.7.3
    at: 2026-11-05T08:30:17.980Z
---

# Core Architecture

OpenWiki provides a structured documentation framework with automated bootstrapping, centralized configuration, and task-aware context retrieval. The core components work together to create, update and maintain documentation aligned with source code changes.

## Components

### Bootstrap

The bootstrap system initializes OpenWiki documentation directories and templates. Key responsibilities:

- Validates documentation directories and template files  
- Creates OpenWiki directory structure
- Copies template files while preserving existing pages  
- Supports dry runs for validation
- Provides CLI interface for manual execution

**Key Files:**
- `src/bootstrap.mjs`: Main bootstrap logic

### Configuration Management

The configuration system manages OpenWiki settings and environment variables. Key features:

- Defines default configuration values
- Validates configuration keys and values  
- Allows provider-specific configuration (OpenRouter, Google, custom)
- Handles atomic writes to config file
- Supports CLI-based config updates

**Key Files:**  
- `src/config.mjs`: Configuration loading and validation

### Context Provider

The context provider retrieves task-relevant documentation and source code references. Main capabilities:

- Reads projections and explicit source references
- Validates source file access and size limits
- Extracts relevant excerpts based on task terms
- Follows Markdown and wiki-style links
- Integrates with wiki refresh system for staleness detection

**Key Files:**
- `src/context-provider.mjs`: Context retrieval logic
- `src/search.mjs`: Wiki search integration 
- `src/refresh.mjs`: Staleness detection

## Relationships

```mermaid
graph TD
    Bootstrap --> Configuration
    Bootstrap --> ContextProvider
    Configuration --> ContextProvider
```

The bootstrap system initializes the environment required by both configuration and context provider. The configuration system provides settings that control context provider behavior.

## Key Characteristics

- **Declarative**: Minimal runtime dependencies, focused on documentation artifacts
- **Extensible**: Supports custom providers and workflows
- **Secure**: Validates paths, sizes and access patterns
- **Reliable**: Atomic writes and validation checks
