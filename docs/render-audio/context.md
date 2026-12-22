# Render & Audio Rules
- **Visuals:** Dark-mode cyber-mecha UI, dorsal-view winged interceptor mechs (`Seraph-Halo`, `Sovereign-EX`), crisp *Block Blast* combo feedback.
- **Caching:** Generate normal and 4-frame Ultimate sprite strips in `prewarmMechSprites()` before frame 1. Keep drone glows baked into cached sprites.
- **Audio (`js/audio.js`):** Maintain the 48ms minimum interval on *Ode to Joy* pitch-escalating kill notes.
- **HUD Layout (`js/config.js`, `js/render/hudRenderer.js`):** `HUD_LAYOUT` is frozen in `js/config.js` (same pattern as `HIGHWAY_GEOMETRY` in `js/combat/projection.js`); consume `SCORE_STACK_Y_RATIO` (`0.004`), `OVERHEAT_Y_RATIO` (`0.14`), `BANNER_Y_RATIO` (`0.24`) and `CALLOUT_Y_RATIO` (`0.42`) instead of inline literals.
