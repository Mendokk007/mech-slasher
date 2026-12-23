## Context Lifecycle
- **Hard line cap:** 80 lines. **Gate 3 consolidation trigger:** 70 lines.
- Rules are updated in place, never appended in duplicate.
- Superseded rules are marked `[SUPERSEDED by YYYY-MM-DD]` and removed on the next consolidation cycle.

## Domain Rules
Domain context files live in `docs/core/context.md` (frozen geometry & VSync pipeline), `docs/combat/context.md` (waves, bosses, upgrades), `docs/render-audio/context.md` (`HUD_LAYOUT`, audio mix), `docs/ui-meta/context.md` (Hangar, Gacha, save data); `index-map.md` is the authoritative file-level Catalog; `docs/roadmap.md` and `docs/sessions/log.md` hold roadmap and playtest state. Read only the domain `context.md` required by the task.
