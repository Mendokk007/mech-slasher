# Project Map & Agent Mandates

## 1. Directory Routing
- `01-identity-and-rules/` -> Read `context.md` (constraints, primitives, quality bar) and `taste-anchors/README.md` before creating deliverables. Reference `playbook-v4.2.md` only when a Task Envelope's Stop Condition fires or these mandates don't cover the situation.
- `02-domain-knowledge/` -> Read local `context.md` first for domain rules, formulas, and anti-patterns.
- `03-entities-and-state/` -> Read `entity-map.md` first, then `entity-tracker.csv` or the specific file in `records/`.
- `04-work-sessions/` -> Read `STATE.md` and `questions.md` before starting; store session logs in `session-XX/`.
- `05-outputs-and-packets/` -> Save final deliverables and standalone HTML inspection packets here.

## 2. Execution Modes
- **Envelope Mode (Default):** If given `04-work-sessions/session-XX/envelope.md`, follow its Target Folders, Output Path, Turn Budget, Scope Boundary, and Stop Condition strictly.
- **Quick Task Bypass Mode:** For isolated single-file edits, copy tweaks, or single-row CSV updates with no architectural or rule changes, execute directly without an Envelope. Still update `STATE.md` (and `questions.md` if a reusable prompt emerged) before closing. If a Quick Task starts to sprawl beyond 3 file edits, stop, update `STATE.md`, and report so it can be promoted to Envelope Mode.

## 3. Hard Mandates (Non-Negotiable)
- DO stop, update `STATE.md` with progress so far, and report if you hit the Task Envelope's Turn Budget without completing the task. Do not continue looping past the budget.
- DO read target `context.md` and `04-work-sessions/questions.md` before generating deliverables.
- DO write updates directly to disk during the session (relying on Git diff for auditability).
- DO cap `context.md` files at 80 lines; compress oldest low-frequency rules into one-line triggers if needed.
- DO NOT load unrelated folders; navigate progressively.
- DO NOT invent facts, stats, or records not grounded in this workspace.
- DO NOT send external communications or push commits without human approval.

## 4. Mandatory Session Closure Output
Before ending any session, update `04-work-sessions/STATE.md` first, append to `04-work-sessions/questions.md` (if applicable), and output this exact block verbatim (never omit `BECAUSE` or `N/A`):

~~~markdown
## Session Closure — {session-id}
- **Target `context.md`**: {Updated `<path>` with `<rule>` BECAUSE `<human directive / timestamp>` | OR `N/A — no new rules this session`}
- **Updated `STATE.md`**: {Yes — summary of phase/next step}
- **Appended `questions.md`**: {Sharpened question added | OR `N/A — routine task`}
- **Updated `entity-tracker.csv`**: {Yes (`<rows>`) | OR `No`}
- **Files read**: {comma-separated list}
- **Files modified**: {comma-separated list}
~~~
