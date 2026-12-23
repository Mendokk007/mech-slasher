# Entity Map — MECH SLASHER

## Schema
- One homogeneous `.md` record per entity/mechanic/boss in `03-entities-and-state/records/`.
- Each record uses: `# Entity`, `- **Category**`, `- **Source**`, `- **Status**`, `## Defined Properties (from source)`, `## Playtest Observations`.
- `entity-tracker.csv` is the structured registry: `id,category,name,source,status,record_path,notes`.
- Never invent stats, bosses, upgrades, or playtest observations; every property must cite `js/config.js`, `docs/`, or the handoff.

## Categories
| Category | Count | Source |
|---|---|---|
| Mech | 6 | `MECH_POOL` in `js/config.js` |
| Boss | 7 | `BOSS_ARCHETYPES` in `js/config.js` |
| Drone Tier | 4 | `DRONE_TIERS` in `js/config.js` |
| Roguelite Upgrade | 5 | `ROGUELITE_UPGRADES` in `js/config.js` |
| Phase | 4 | `PHASES` in `js/config.js` |
| System | 3 | `docs/core/context.md`, `docs/render-audio/context.md`, `docs/ui-meta/context.md`, `js/config.js` |

## Lookup Rules
1. Read this map first, then `entity-tracker.csv` for the entity's status and record path.
2. Open only the specific `records/<id>.md` needed for the active task.
3. For source-of-truth numbers, verify against `js/config.js` before editing or reporting stats.
4. Session 01 playtest results append under `## Playtest Observations`; do not overwrite defined properties.
