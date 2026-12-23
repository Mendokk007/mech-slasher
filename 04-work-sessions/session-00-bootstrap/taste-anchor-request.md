# Taste Anchor Request (Rule 8) — RESOLVED

> **Rule 8:** Before producing any deliverable in a domain, the model must match two seeded exemplars in `01-identity-and-rules/taste-anchors/` OR a confirmed `## Quality Bar` in `01-identity-and-rules/context.md`. Do not proceed to Phase 3 without one of these.

## Option offered
1. Seed `anchor-01-<label>.<ext>` and `anchor-02-<label>.<ext>` in `01-identity-and-rules/taste-anchors/` (two past deliverables or "this is the bar" artifacts), plus the existing `README.md`.
2. Confirm the blueprint-inferred `## Quality Bar` below.

## User decision (2026-12-24)
**Option 2 — inferred `## Quality Bar` CONFIRMED.** The Agent writes this verbatim under `## Quality Bar` in `01-identity-and-rules/context.md` during bootstrap Step B:

```markdown
## Quality Bar
- **Locked geometry & layout:** Never alter frozen `HIGHWAY_GEOMETRY` (`js/combat/projection.js`, `js/config.js`) or `HUD_LAYOUT` (`js/config.js`); `DEEMO_LANES = [-1.0, -0.5, 0.0, 0.5, 1.0]` and `0.965H` breach/overheat `0.31H` rules are immutable unless the human directs otherwise.
- **Zero-stutter 120 Hz craft:** Nearest-target `snapToVSync (0.85ms)` + `smoothedDt`; pre-allocated pools with ring-buffer cursors; zero per-frame allocations, zero `shadowBlur`, zero per-frame `"lighter"` composites; `MAX_ENEMIES 64`, `MAX_MISSILES 48`, `MAX_VISIBLE_TEXTS 12`, `MAX_DPR 1.0`; audio `48ms` *Ode to Joy* rate-limit, `120ms` BGM fade, `0.95` SFX headroom.
- **Save & UI containment:** Save key `mech_slasher_v4_save`, legacy `Credits`/`Alloy` + `m1` migration, strict numeric/boolean clamping, `try/catch` in-memory fallback; `#gameCanvas` `contain: strict` + `will-change: transform`.
- **Minimal diffs:** Targeted search-and-replace edits only; never full-file rewrites or output of unmodified files; every modified `.js` passes `node --check`.
- **Concise reporting:** Bullet-report modified file paths, changed line ranges, `node --check` status, and edge cases; no code dumps. Closure block printed verbatim with `BECAUSE` or `N/A` — never omit either.
```
