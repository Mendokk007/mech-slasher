# MECH SLASHER — 5-Phase Development Roadmap (COMPLETE)

## Phase 1: Core Feel, Hitbox & VSync Verification (COMPLETE)
- **Files:** `docs/core/context.md`, `docs/combat/context.md`, `js/combat/enemySystem.js`, `js/combat/waveDirector.js`
- [x] **Sweep-Ellipse & `PERFECT!` Tuning:** Verify `prevMech` -> `mech` cleave forgiveness at high mouse speeds and `PERFECT!` vs. normal hit thresholds.
- [x] **5-Lane Wave Pacing:** Playtest `01/04 SCOUT` (6s) and `02/04 SWARM` (14s) across `DEEMO_LANES` for rhythmic flow without impossible simultaneous splits; balance wave pacing/spawn cadence so it doesn't tire out the player's hand.
- [x] **Breach Rule & Boss Projectile Bugfix:** Enemies passing `0.965H` trigger bottom-line hit VFX/flash with `12 HP` damage (`MISS_HP_PENALTY`, gated behind Ultimate/invuln); boss attacks only deal HP damage on direct collision (no off-screen pass-through damage).
- [x] **Action-Packed Pacing & Ultimate Light-Speed Rush:** Re-tune wave rest/cluster gaps and enemy base speed for high-energy pacing; add temporary enemy Z-speed boost (`~1.6x`) during `RMB` Ultimate with full breach immunity and clean revert on exit.
- [ ] **Highway-Aligned Forward Particles:** Re-angle forward-flight speed particles in `worldRenderer.js` to radiate along `HIGHWAY_GEOMETRY` vanishing-point perspective rays.
- [x] **Ultimate Stress Test & Deep Stutter Hunt:** Trigger `RMB` Seraph Wings Ultimate (`1.35x` reach, `1.45x` enemy speed, `1.18x` spawn rate, light-speed enemy Z-speed boost) during dense swarms and verify zero VSync frame stutters; deep stutter hunt (GC allocations, `shadowBlur`, canvas state churn) for buttery-smooth VSync.
- [x] **Overheat Zone Clarity:** Confirm `OVERHEAT_ZONE_Y_RATIO (0.25H)` warning line and tick damage feel fair against spawn-camping.

## Phase 2: Boss Archetypes & Enraged Combat (COMPLETE)
- **Files:** `docs/combat/context.md`, `js/combat/phaseMachine.js`, `js/config.js`, `js/render/worldRenderer.js`
- [x] **Missile-Only Boss Damage & Cooldown Overdrive:** Boss HP damage is exclusive to `LMB` homing missile impacts on active weak points (no proximity/melee damage); base missile cooldown buffed to `7.0s` (floor `5.5s`) with a `5.0s` Ultimate overdrive that clamps on activation and reverts cleanly when Ultimate ends.
- [x] **5-Archetype Differentiation:** Audit `BOSS_ARCHETYPES` so each boss has distinct movement, weak-point placement, and attack cadence.
- [x] **Proximity Weak Points & `LMB` Priority:** Verified `LMB` Valkyrie Homing Salvo already locks onto active boss weak points before stray drones in `weapons.js` (targeting/acquisition confirmed active).
- [x] **Enraged Overdrive & 45s Timer:** Balance boss HP and enraged bullet-hell ring density against the 45s kill timer.
- [x] **Additional Boss Archetypes:** Add more boss archetypes, each with unique attack patterns.

## Phase 3: Roguelite Synergies & Loop Escalation (COMPLETE)
- **Files:** `docs/combat/context.md`, `js/combat/phaseMachine.js`, `js/combat/scoring.js`, `js/config.js`
- [x] **Upgrade Pool Balance:** Review `ROGUELITE_UPGRADES` so post-`BREATHER` choices synergize across cleave, missiles, and Ultimate charge.
- [x] **Loop 2+ Scaling:** Tune tempo and HP escalation after cycle 1 so Loop 2 and Loop 3 test mastery rather than sudden stat walls.

## Phase 4: Hangar, Gacha & Progression UX (COMPLETE)
- **Files:** `docs/ui-meta/context.md`, `js/main.js`, `js/state.js`, `index.html`, `style.css`
- [x] **End-of-Run Payouts:** Verify `Credits` and `Alloy` rewards scale cleanly with score, combo grade, and bosses defeated.
- [x] **Gacha & Collection Flow:** Polish pull feedback, duplicate conversion, and stat comparisons.
- [x] **Mech Leveling (`MAX_LEVEL = 10`):** Confirm stat scaling translates tangibly into combat feel for *Seraph-Halo*, *Sovereign-EX*, and `MECH_POOL`.

## Phase 5: Audio-Visual Juice & Release Lock (COMPLETE)
- **Files:** `docs/render-audio/context.md`, `js/audio.js`, `js/render/hudRenderer.js`, `js/render/combatRenderer.js`, `js/renderer.js`, `js/state.js`, `js/main.js`
- [x] **Audio Mix & Rate-Limit Check:** Verify *Ode to Joy* pitch escalation (`48ms` rate-limit), `~120ms` BGM fade-out before track switches, and `<= 0.95` SFX headroom cap during dense multi-kills + `% 10` burst chords.
- [x] **HUD & Readability:** Check upper-center score/combo stack, phase banners, and bottom status cluster at `1080p` and `720p`.
- [x] **Center-Screen Combo & Score:** Center-aligned Score & Combo stack at `W * 0.5` with clamped `H / 720` scaling, drawn after VFX, plus lightweight `drawEdgeFlicker()` damage/Ult edge pulses.
- [x] **Save Integrity:** Sanitized Settings on `load()`, `try/catch`-guarded `localStorage` with in-memory fallback + one-time warning toast, and guarded `resetSaveBtn` reset path.
