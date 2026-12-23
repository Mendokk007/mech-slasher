# AGENTS.md — MECH SLASHER Routing Map

## Workflow & Token Rules
- **Map, Not a Novel:** Read ONLY the `context.md` and files listed in `index-map.md` for the active task; skip unrelated modules.
- **Minimal Diffs Only:** Use targeted search-and-replace edits on changed blocks; never output or rewrite unmodified files.
- **Concise Replies:** Bullet-report modified paths, changed line ranges, and `node --check` status; no code dumps.

## Context Routing
- **File Lookup:** `index-map.md`
- **Roadmap & State:** `docs/roadmap.md` | `docs/sessions/log.md`
- **Core / Geometry / Loop:** `docs/core/context.md`
- **Combat / Waves / Bosses:** `docs/combat/context.md`
- **Rendering / VSync / Audio:** `docs/render-audio/context.md`
- **HUD / Modals / Save Data:** `docs/ui-meta/context.md`
- **Control Plane Folders:** `01-identity-and-rules/` (`context.md`, `taste-anchors/README.md`, `playbook-v4.2.md` reference) | `02-domain-knowledge/context.md` (domain rules) | `03-entities-and-state/` (`entity-map.md` -> `entity-tracker.csv` -> `records/*.md`) | `04-work-sessions/` (`STATE.md`, `questions.md`, `session-XX/`) | `05-outputs-and-packets/` (deliverables & packets)
- **Closure Checker:** `scripts/verify-closure.py` (`python scripts/verify-closure.py`; `--quick` for bypass)

## Execution Modes
- **Envelope Mode (Default):** Follow `04-work-sessions/session-XX/envelope.md` Target Folders, Output Path, Turn Budget, Scope Boundary, Acceptance Criteria, and Stop Condition strictly.
- **Quick Task Bypass Mode:** Isolated single-file edits with no rule/architecture changes only; stop, update `STATE.md`, and report for promotion if it sprawls past 3 file edits.

## Hard Mandates
- Read `04-work-sessions/STATE.md` and `04-work-sessions/questions.md` before starting; write updates to disk during the session (Git diff is the audit trail).
- Cap `context.md` at 80 lines (`>= 70` triggers Gate 3 — flag to Orchestrator); stop at the Envelope's Turn Budget with progress in `STATE.md`; stop and report on its Stop Condition instead of guessing.
- Do not load unrelated folders, invent facts/stats/rules not grounded in the workspace, or `git init/add/commit/tag/push` without explicit human approval.

## Mandatory Session Closure
Update `04-work-sessions/STATE.md` first, append to `04-work-sessions/questions.md` when a reusable prompt emerged, run `python scripts/verify-closure.py` (or `--quick` for bypass), resolve any `FAIL` and explain `REVIEW`/`WARN`, then print this exact block verbatim (never omit `BECAUSE` or `N/A`):

~~~markdown
## Session Closure — {session-id}
- **Target `context.md`**: {Updated `<path>` with `<rule>` BECAUSE `<human directive / timestamp>` | OR `N/A — no new rules this session`}
- **Updated `STATE.md`**: {Yes — summary of phase/next step}
- **Appended `questions.md`**: {Sharpened question added | OR `N/A — routine task`}
- **Updated `entity-tracker.csv`**: {Yes (`<rows>`) | OR `No`}
- **Files read**: {comma-separated list}
- **Files modified**: {comma-separated list}
~~~