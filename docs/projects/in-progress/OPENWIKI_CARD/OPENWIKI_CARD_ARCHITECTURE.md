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

## OW-H01 Native wiki atlas and portable blocks

The existing panel identity becomes the native Home. The module calls `host.run` with explicit workspace `hubs`, `search`, `graph` and recorded `status` arguments. It projects bounded results into text and structured lists. The graph uses real node labels and link endpoints. Each read has its own empty and failed state. Search is explicit and uses one positional argument plus a fixed result limit.

The root `DESIGN.md` defines the atlas palette, type and layout. `ui/chunks/` holds one block per owner CLI operation. The atlas block references the panel. Status, counts, operation results and schema pointers are catalog metadata. Evidence passages and repository content stay in the authenticated panel.

Credentials use the shared Auth Settings surface. Token status is based on Auth metadata and fails explicitly when metadata is unavailable. Only the two declared providers accept a terminal stdin write. The Mesh helper quotes each remote CLI argument and forwards generation dry-run. Ingest emits JSON only when requested and includes planned counts separately from completed imports.

The status payload uses the packaged build receipt as the bundled-version source and the watcher file for observation metadata. The watcher starts from the bundle version when no recorded state exists.

The search control dispatches the owner read from a click or Enter key. It uses the sandbox's message bridge without native form submission.

## OW-H02 Schedule and exclude block coverage

`ui/chunks/nightly-node.md` documents `schedule` and `ui/chunks/excluded-repositories.md` documents `exclude`. Both are hand-authored instructional page blocks in the style of the existing settings blocks; both operations are writes, so the blocks describe the deliberate terminal command and embed no control. `test/chunks.test.mjs` reads each block's front matter and checks it against `plugin.json`: every declared operation has a page block, and every block operation and data pointer names a declared operation. The host validator (`total-recall plugin chunks validate`) remains the authority for the SSSS document contract.
