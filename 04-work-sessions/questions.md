# Sharpened Questions Log
> **Maintenance Rule:** Keep the 15 most recent entries here. When entry #16 is added, move the oldest entries to `04-work-sessions/questions-archive.md`.

## Session 01 - 2026-12-24
- **Question asked:** Execute `04-work-sessions/session-01/envelope.md` in Envelope Mode: follow Target Folders, Output Path, Turn Budget (40), Scope Boundary, Acceptance Criteria, and Stop Condition strictly; run `python scripts/verify-closure.py`; print the canonical closure block verbatim. No game-code edits, no git add/commit/tag/push without explicit human approval.
- **What made it sharp:** Explicit no-game-code-edit boundary plus per-item observed-result acceptance criteria forced browser-driven verification against live modules instead of source-only inference.
- **Better version to reuse next time:** "Playtest `<game>` at `<local URL>` with no source edits: drive the real UI and inspect same-origin live ES modules to verify `<mechanic list>` with exact observed values; log any doc/rule mismatch with BECAUSE into `<target>/context.md` and stop without committing."
- **Folder path the answer lived in:** `04-work-sessions/session-01/playtest-report.md`, `04-work-sessions/session-01/critique.md`, `docs/combat/context.md`
