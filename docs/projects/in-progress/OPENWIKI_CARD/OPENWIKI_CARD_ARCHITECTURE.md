# OPENWIKI_CARD — Architecture

> **Project Prefix**: `OPENWIKI_CARD`
> **Kanban State**: 🏗️ In Progress
> **Author**: Antigravity
> **Date**: 2026-10-25
> **Based on audit**: `OPENWIKI_CARD_AUDIT.md` (Complete, `650ffcb1daaf348398148caa81547500a4d22d0c`)

---

The face consumes owner operations. The reduced brick and generator have different delivery contracts; neither is a substitute for installed host dispatch. Use real owner JSON, explicit scope and write receipts when the card reads or ingests documentation.

## 1. System Overview
The OpenWiki Card (`<tr-openwiki-card>`) runs inside an isolated iframe sandbox managed by Total Recall. It communicates with the host system via `host.run()`, loading live documentation hubs, file metadata, and ingestion execution directly from CLI operations.

```
┌─────────────────────────────────────────────────────────────┐
│ Total Recall Host (PluginPanel iframe sandbox)              │
│                                                             │
│  <tr-openwiki-card> Custom Element                          │
│  ┌─────────────────────────┐  ┌──────────────────────────┐  │
│  │ Documentation Hub Tree  │  │ Ingest Controller Deck   │  │
│  │ (Path, Lines, Bytes)    │  │ (Path, Dry-Run, Run)     │  │
│  └────────────┬────────────┘  └─────────────┬────────────┘  │
│               │                             │               │
│  ┌────────────┴────────────┐  ┌─────────────┴────────────┐  │
│  │ Bootstrap Action Deck   │  │ Results Inspector        │  │
│  │ (Sovereign OS Skeleton) │  │ (Pages Scanned, Facts)   │  │
│  └────────────┬────────────┘  └─────────────┬────────────┘  │
└───────────────┼─────────────────────────────┼───────────────┘
                │ host.run('status', ['--json'])
                ▼
┌─────────────────────────────────────────────────────────────┐
│ Total Recall OpenWiki Engine                                │
│  - src/ingest.mjs (Markdown Ingestion & Memory Compiler)    │
│  - src/bootstrap.mjs (Standard Wiki Page Generator)         │
└─────────────────────────────────────────────────────────────┘
```

## 2. Component Structure
The Web Component uses open Shadow DOM:
1. **Brand Header:** Bespoke typographic badge (`[BRAIN//DUMP]`), knowledge amber accent, and hub counter.
2. **Hub Roster Matrix:** Interactive list of discovered documentation files (`openwiki/*.md`), rendering title, path, file size, and line count.
3. **Ingestion Deck:** Interactive controls for cross-repo documentation ingest, with target path input, dry-run toggle, and run button.
4. **Structured Results Inspector:** Real-time feedback box rendering structured execution receipts without terminal stdout dumps.

## 3. Data Flow & Contract Parsing
The card queries hubs via:
```javascript
const status = await this.host.run('status', ['--json']);
```
The incoming JSON structure follows:
```typescript
interface OpenWikiStatus {
  hubs: Array<{
    title: string;
    path: string;
    lines: number;
    size_bytes: number;
    updated_at?: string;
  }>;
  total_hubs: number;
  total_lines: number;
}
```
If operations fail, the interface renders fail-closed dashes (`—`) without fabricating mock hubs.

## 4. Design System Tokens
All styling binds directly to standard theme properties:
- Background: `var(--bg-secondary, #0f172a)`
- Text Primary: `var(--text-primary, #f8fafc)`
- Text Secondary: `var(--text-secondary, #94a3b8)`
- Border Line: `var(--border, #334155)`
- Accent Brand: `var(--card-accent, #facc15)`
- Success Tone: `var(--tone-ok, #10b981)`
- Warning Tone: `var(--tone-warn, #f59e0b)`
- Danger Tone: `var(--tone-danger, #ef4444)`
All interactive elements maintain 44px minimum touch targets and respond to `prefers-reduced-motion` media queries.
