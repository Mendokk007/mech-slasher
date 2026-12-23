# Playtest Report — Session 01 (Pre-v1.0 End-to-End)

- **Environment:** `http://localhost:3000/` (Python `http.server` on 127.0.0.1:3000), in-app Chromium browser + live ES-module introspection on the same-origin module instances; no game files modified.
- **Baseline:** Credits `400`, Alloy `20`, `SERAPH-HALO`, `mech_slasher_v4_save`, `MAX_LEVEL = 10`; browser console showed 0 JS exceptions (3 Chromium `UnknownError` pointer-lock automation messages at `line 1 column 1`, no game module stack).
- **Scope:** Cycle 1 -> Cycle 3+, Hangar, Gacha, System save reset, draft/pause overlays, boss/breach/Ult/overheat rules.

## Handoff §5 Acceptance Checklist — Observed Results

| Item | Observed result | Verdict |
|---|---|---|
| Non-repeating random bosses (`sim.lastBossVariant`) | 8 consecutive `spawnRandomBoss()` calls produced variants `1,4,6,3,4,6,5,4`; zero back-to-back repeats; `sim.lastBossVariant` equalled active variant each time (`-1` -> `1` on fresh run) | PASS |
| Varied volleys + enraged crossfire darts | All 7 archetypes fired distinct normal/enraged volleys (normal `3–9` rings, enraged `6–14` rings, all <= `MAX_RINGS 84`, `fireCd`/`enragedCd` matched `js/config.js`). AEGIS normal `6` -> enraged `10` (+1 weak-point ring slot +2 crossfire darts). Two consecutive enraged AEGIS volleys had different vector signatures (`205,135;166,181;116,216` vs `189,194;146,259;62,237`) confirming per-volley scalar rolls | PASS |
| `12` HP breach damage at `0.965H` outside Ult | Enemy placed at `projY = 775` with `barY = 777` (`0.965H`); `stepEnemies` -> HP `110 -> 98` (`12` = `MISS_HP_PENALTY`), `missedCount++`, `invulnTimer = 0.45s` | PASS |
| Ult light-speed rush & `5.0s` missile overdrive | `activateUltimate()` at `ultCharge = 1`, `missileCooldown = 8.0` -> `ultActiveTimer = 20`, `ultCharge = 0`, cooldown clamped `8.0 -> 5.0`, `getMissileCooldownMax() = 5.0` (normal `7.0`), banner `SERAPH ROCKET-BOOST // DEEP REACH UNLOCKED (20S)`. Identical `0.1s` enemy Z-step moved `1.65x` further with Ult active than normal (`ULT_ENEMY_SPEED_MULT = 1.65`, `ULT_REACH_MULT = 1.35`). Breach during Ult: HP `110 -> 110` (0 damage, full immunity) | PASS |
| `0.31H` overheat ticks | `mechY = 246` vs threshold `250` (`0.31H`); 2s of `stepSimulation(1/60)` -> `inSpawnZone = true`, `overheatTimer = 2.0`, `15` HP tick (`OVERHEAT_DAMAGE = 15`) at ~1s cadence; `Ult` suspends overheat and `4.0s` fuse triggers meltdown per code. Doc line 6 said `0.25H` — corrected to `0.31H` (see `critique.md`) | PASS (doc reconciled) |
| `#draftModal` + `ESC`/`#pauseOverlay` edge cases | `sim.onDraftStart()` opened `#draftModal` with 3 random cards, `sim.paused = true`, `#pauseOverlay` inactive. `setPaused(true)` while draft open was ignored (no overlay). Clicking `SERAPH CAPACITOR` applied `ultGainMult = 1.5` and `+0.35` `ultCharge`, closed draft, cleared pause (`#pauseOverlay` inactive, `sim.paused = false`). After draft: `setPaused(true)` raised `#pauseOverlay`; `setPaused(false)` cleared it; physical `Escape` released pointer lock and raised `#pauseOverlay` via `pointerlockchange` | PASS |
| Cycle 1 -> Cycle 3+ loop | `advancePhase()` through `BREATHER -> SCOUT` wraps opened `#draftModal` at Cycle 2 and Cycle 3; tempo `1.2878` (C2) -> `1.4552` (C3) = `1.13^(cycle-1)` exponential; `CLUSTER WARHEADS` picked twice (`bonusMissiles 0 -> 6 -> 12`, `missileCdReduction 0 -> 1.5 -> 3`); Cycle 3 boss `VALKYRIE ACE` HP `12464` = `8200 * 1.52` (`+26%`/cycle), `45s` kill timer | PASS |
| Hangar `MAX_LEVEL = 10` | UI click `1x -> 1.25x`, Alloy `20 -> 10`, `LV 1/10`, next cost `25`, `NEED 15 MORE ALLOY`. Fixture (`multLevel = 9`, high Alloy) + UI click -> `LV 10/10`, `3.5x`, button `MAXED` disabled; `GameState.doUpgrade('seraph','mult')` at cap returned `false` | PASS |
| Gacha pulls | 4 UI pulls at `100` credits: `400 -> 0`; `VALKYRIE-S` (RARE · NEW), `KESTREL-07` (COMMON · NEW), then two duplicates `+15 ALLOY SALVAGE` each (`20 -> 50`); `#pullBtn` disabled during each spin and at `0` credits; `selectedMech` remained `seraph` | PASS |
| Two-click save reset | First `RESET` click -> `CONFIRM?`, `dataset.armed = "1"`, save still present; second click -> `mech_slasher_v4_save` removed, Credits `400` / Alloy `20` / `seraph` restored, label back to `RESET` | PASS |

## Caveats & Findings

- **Test-fixture artifact (not a game bug):** An ad-hoc introspection call passed `doUpgrade('seraph','multLevel')` (UI passes `'mult'`), which wrote `multLevelLevel: null` and `materials: null` into the temporary test save. Correct UI key and two-click reset restored clean defaults; no source change required.
- **Chromium pointer-lock messages:** 3 console `UnknownError` entries with `line 1 column 1` came from automated `requestPointerLock` in the in-app browser; no game module stack traces or runtime exceptions observed.
- **Doc mismatches reconciled before closure:** `01-identity-and-rules/context.md:7` (`834aabae` -> `ad9e33c`), `docs/combat/context.md:9` (sequential -> random non-repeating `sim.lastBossVariant`), `docs/combat/context.md:6` (`0.25H` -> `0.31H`). All logged in `04-work-sessions/session-01/critique.md`.
- **Reproducible gameplay bugs / tuning mismatches:** None found. Stop Condition for code fixes not triggered.
- **Release gate:** No `git add`, `git commit`, `git tag -a v1.0`, or `git push` performed — awaiting explicit human approval.
