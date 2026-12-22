# MECH SLASHER Module Index
| File Path | Domain | Responsibility |
|---|---|---|
| `index.html` / `style.css` | UI/Meta | Entry DOM, dark-mode theme, `#gameCanvas` (`contain: strict`, `will-change: transform`) |
| `js/main.js` | UI/Meta | Navigation, Hangar, Gacha Procurement, Collection, Settings, battle lifecycle |
| `js/state.js` | UI/Meta | `localStorage` (`mech_slasher_v4_save`), Credits/Alloy, mech levels (`MAX_LEVEL = 10`) |
| `js/config.js` | Core/Combat | `TUNING`, `DEEMO_LANES`, `PHASES`, `DRONE_TIERS`, `BOSS_ARCHETYPES`, `ROGUELITE_UPGRADES`, `MECH_POOL` |
| `js/audio.js` | Render/Audio | Procedural Web Audio SFX, *Ode to Joy* pitch-escalating notes (48ms rate-limit), phase BGM |
| `js/renderer.js` | Render/Audio | Dorsal mech vectors (`drawDorsalMech`), enemy drones (`drawEnemyDrone`), cached glow sprites |
| `js/combat.js` | Core/Combat | VSync-snapped game loop (`snapToVSync` + `smoothedDt`), input/lifecycle wiring |
| `js/combat/projection.js` | Core/Combat | Immutable 3D `1/z` road projection & `HIGHWAY_GEOMETRY` |
| `js/combat/combatState.js` | Core/Combat | Pre-allocated pools (`enemyPool`, `ringPool`, `slicePool`, `particlePool`, `missilePool`, `wavePool`, `textPool`, `wingTrails`), scratch buffers & spatial grid; `resetRun()` lifecycle reset |
| `js/structures.js` | Core/Combat | Zero-allocation `ObjectPool`, `TrailRingBuffer`, `SpatialGrid2D` and `EventBus` primitives |
| `js/combat/simulation.js` | Core/Combat | Per-frame simulation orchestrator, overheat zone check, boss timer, deferred run-over/boss-clear flush |
| `js/combat/waveDirector.js` | Core/Combat | Rhythmic 5-lane enemy wave & pattern spawner |
| `js/combat/enemySystem.js` | Core/Combat | Enemy motion, swept-ellipse cleave detection, `PERFECT!` timing, breach damage |
| `js/combat/weapons.js` | Core/Combat | Valkyrie homing salvo, missile targeting/weak-point priority, Ultimate activation & revert |
| `js/combat/phaseMachine.js` | Core/Combat | 4-phase sawtooth loop (`SCOUT` -> `SWARM` -> `BOSS` -> `BREATHER`) & tempo/cycle escalation; Phase 3 roguelite upgrades not yet applied |
| `js/combat/bossController.js` | Core/Combat | Boss spawn/archetype rotation, weak-point damage, bullet patterns, direct-collision hull damage |
| `js/combat/scoring.js` | Core/Combat | Score, combo multipliers, judgment grading |
| `js/combat/effects.js` | Combat/Render | Screen shake, zoom punch, hit-stop triggers |
| `js/combat/pointerLock.js` | Core/Combat | Full-viewport Pointer Lock handling (`ESC` pause) |
| `js/combat/input.js` | Core/Combat | Mouse movement, `LMB` missiles, `RMB` Ultimate, `B` boss-skip debug key |
| `js/render/combatRenderer.js` | Render/Audio | Camera shake/zoom, pre-warmed mech & 4-frame Ultimate sprite strips, scanlines |
| `js/render/worldRenderer.js` | Render/Audio | Cached backdrop/road, scrolling dividers, boss rendering, bucket-sorted drone blits |
| `js/render/hudRenderer.js` | Render/Audio | Upper-left score/combo, phase banners, ability callouts, debug overlay |
