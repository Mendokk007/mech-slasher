# Inferred Folder Tree — MECH SLASHER (Additive Folder Method Upgrade)

- **Project root:** `D:\Games\mech-slasher`
- **Upgrade strategy (CONFIRMED 2026-12-24):** additive — keep the working game layout (`AGENTS.md`, `CLAUDE.md`/`GEMINI.md`/`START_HERE.md`, `index-map.md`, `docs/`, `js/`, `audio/`, `index.html`, `style.css`) intact and layer the Folder Method control plane on top. No game files move.
- **Legend:** `[existing]` = untouched in this upgrade · `[upgrade]` = minimally extended by the Agent in Session 00 · `[new]` = created by the Agent from `master-template/`

```
mech-slasher/
├── AGENTS.md                          [upgrade] real map (14 -> <=60 lines; Envelope Mode + closure)
├── CLAUDE.md / GEMINI.md / START_HERE.md  [existing] single-line shims -> AGENTS.md
├── index-map.md                       [existing] Catalog: 22 ES modules -> domain/responsibility
├── README.md, index.html, style.css   [existing] entry UI, dark theme, #gameCanvas
├── js/, audio/                        [existing] game modules + audio assets (no relocation)
├── .git/, .gitignore                  [existing] main @ 834aabae, clean tree
│
├── 01-identity-and-rules/
│   ├── context.md                     [new] Context Lifecycle header + Project Identity,
│   │                                         ## Harness Primitives Available, ## Quality Bar
│   ├── taste-anchors/
│   │   └── README.md                  [new] "These are the quality bar."
│   └── playbook-v4.2.md               [new] Agent copies from uploaded Playbook (Step C)
│
├── 02-domain-knowledge/
│   └── context.md                     [new] context.md lifecycle + pointer to docs/*/context.md
│
├── docs/                              [existing] domain specialist contexts (<=80 lines each)
│   ├── core/context.md                [existing] frozen geometry & VSync pipeline
│   ├── combat/context.md              [existing] waves, bosses, roguelite upgrades
│   ├── render-audio/context.md        [existing] HUD_LAYOUT, audio mix
│   ├── ui-meta/context.md             [existing] Hangar, Gacha, save data
│   ├── roadmap.md                     [existing] Phases 1-5 COMPLETE
│   └── sessions/log.md                [existing] human-readable playtest log (append-only)
│
├── 03-entities-and-state/
│   ├── entity-map.md                  [new/agent] Catalog: schema, categories, when to read
│   ├── entity-tracker.csv             [new/agent] structured registry
│   └── records/                       [new/agent] Shelf: one .md per entity/mechanic/boss
│
├── 04-work-sessions/
│   ├── STATE.md                       [new] <=30 lines, current phase + recommended next task
│   ├── questions.md                   [new] sharpened-questions log (<=15 entries)
│   ├── questions-archive.md           [new] Gate 3 archive
│   ├── session-00-template/
│   │   ├── envelope.md                [new] Task Envelope schema (paste pack §5)
│   │   └── critique.md                [new] human critique table
│   ├── session-00-bootstrap/          [ORCHESTRATOR] the six Day-One artifacts
│   └── session-01/envelope.md         [ORCHESTRATOR] first Envelope (copy of first-envelope.md)
│
├── 05-outputs-and-packets/            [new/agent] playtest reports, v1.0 release packet, HTML viewers
├── scripts/
│   └── verify-closure.py              [new] deterministic Gate 2 / Gate 3 checker
└── master-template/                   [ORCHESTRATOR] 13 byte-exact starter files (Day-One only)
```

## ICM Primitives Mapping
| Primitive | This project | Purpose |
|---|---|---|
| **Catalog** | `AGENTS.md`, `index-map.md`, `03-entities-and-state/entity-map.md` | Pointer-only maps: what exists and when to read it |
| **Sequence** | `04-work-sessions/session-XX/` (bootstrap → 01 → 02…) | Ordered work sessions with Envelope, critique, debrief |
| **Shelf** | `03-entities-and-state/records/` | One homogeneous `.md` record per entity/mechanic/boss |
| **Domain specialists** | `docs/<domain>/context.md`, `01-identity-and-rules/context.md`, `02-domain-knowledge/context.md` | Progressive disclosure via local `context.md` |

## Human-Browsability Test (Rule 5)
Every path is self-explanatory: a human can open `04-work-sessions/` and find the current state, the next Envelope, and past critiques in under 30 seconds without any AI. No opaque generated filenames.
