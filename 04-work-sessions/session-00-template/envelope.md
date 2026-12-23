## Task Envelope — {session-id}
- **Roadmap Item**: {Phase / milestone reference}
- **Goal**: {One sentence defining the desired outcome}
- **Target Folders** (point, never inline rules):
  - Read first: `04-work-sessions/STATE.md` -> `{target}/context.md`
  - Then read: `03-entities-and-state/entity-map.md` -> `{specific record or CSV}`
- **Output Path**: {Explicit file path(s) — never a bare folder path unless generating a numbered batch in `records/`}
- **Turn Budget**: {10 for simple edits | 20 for single-file changes | 40 for multi-file features | 60 for architecture/scaffolding}
- **Scope Boundary**: {What NOT to touch}
- **Closure Required**: YES
  - Update `04-work-sessions/STATE.md`
  - Update `{target}/context.md` if new rules were confirmed (or log `N/A` in closure checklist)
  - Append sharpened question to `04-work-sessions/questions.md` (if applicable)
  - Update `03-entities-and-state/entity-tracker.csv` (if entity state changed)
- **Acceptance Criteria**:
  - [ ] {Objective verification condition 1}
  - [ ] {Objective verification condition 2}
- **Stop Condition**: If {ambiguity or blocker}, stop and report instead of guessing.

Turn Budget calibration (set in every Envelope):

10 — simple edits: 1 context.md + 1 file

20 — single-file deliverables: 1–2 context.md + 1 new/rewritten file

40 — multi-file features: 2+ context.md + 2–4 coordinated files

60 — architecture/scaffolding or cross-folder consolidation

If the Agent hits the budget, it stops, updates STATE.md with progress so far, and reports. Do not continue looping past the budget.
