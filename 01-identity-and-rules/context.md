## Context Lifecycle
- **Hard line cap:** 80 lines. **Gate 3 consolidation trigger:** 70 lines.
- Rules are updated in place, never appended in duplicate.
- Superseded rules are marked `[SUPERSEDED by YYYY-MM-DD]` and removed on the next consolidation cycle.

## Project Identity
MECH SLASHER — zero-stutter 120 Hz VSync browser rhythm-slasher; 22 ES modules, 5-phase road map COMPLETE at actual HEAD `ad9e33c`, pre-v1.0 playtest complete (Session 01); `AGENTS.md` + `index-map.md` + `docs/<domain>/context.md` are the domain routing map. BECAUSE human directive 2026-12-24 corrected stale `834aabae` handoff ref to actual HEAD `ad9e33c`.

## Harness Primitives Available
`read`, `write`, `edit`, `glob`, `grep`, `shell` (`node --check`, `python`, `git`, `npx serve`), `browser` (45 tools incl. preview), `subagent`, `execute` (Code Mode), `webfetch`, `websearch`, `image generate`, `opencode` MCP resource listing. **Absent:** Gmail/email connector. Use `browser` + local server for playtest; `git` CLI for release only with explicit human approval.

## Quality Bar
- **Locked geometry & layout:** Never alter frozen `HIGHWAY_GEOMETRY` (`js/combat/projection.js`, `js/config.js`) or `HUD_LAYOUT` (`js/config.js`); `DEEMO_LANES = [-1.0, -0.5, 0.0, 0.5, 1.0]` and `0.965H` breach/overheat `0.31H` rules are immutable unless the human directs otherwise.
- **Zero-stutter 120 Hz craft:** Nearest-target `snapToVSync (0.85ms)` + `smoothedDt`; pre-allocated pools with ring-buffer cursors; zero per-frame allocations, zero `shadowBlur`, zero per-frame `"lighter"` composites; `MAX_ENEMIES 64`, `MAX_MISSILES 48`, `MAX_VISIBLE_TEXTS 12`, `MAX_DPR 1.0`; audio `48ms` *Ode to Joy* rate-limit, `120ms` BGM fade, `0.95` SFX headroom.
- **Save & UI containment:** Save key `mech_slasher_v4_save`, legacy `Credits`/`Alloy` + `m1` migration, strict numeric/boolean clamping, `try/catch` in-memory fallback; `#gameCanvas` `contain: strict` + `will-change: transform`.
- **Minimal diffs:** Targeted search-and-replace edits only; never full-file rewrites or output of unmodified files; every modified `.js` passes `node --check`.
- **Concise reporting:** Bullet-report modified file paths, changed line ranges, `node --check` status, and edge cases; no code dumps. Closure block printed verbatim with `BECAUSE` or `N/A` — never omit either.
