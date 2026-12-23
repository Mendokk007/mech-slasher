## Bootstrap Prompt — MECH SLASHER (Additive Folder Method Upgrade)

You are the Agent (OpenCode / Claude Code / Cursor). Execute this bootstrap to add the Folder Method control plane to the existing project at `D:\Games\mech-slasher`. Do not invent folders. Do not omit folders. Do not relocate game files. When done, report the tree you created and any deviations.

### 0. Confirm `master-template/` exists (the Orchestrator created it on Day One)
The Orchestrator wrote the 13 starter files to `D:\Games\mech-slasher\master-template/`. Verify all 13 exist at the documented paths:
- `master-template/AGENTS.md`
- `master-template/CLAUDE.md`
- `master-template/GEMINI.md`
- `master-template/START_HERE.md`
- `master-template/scripts/verify-closure.py`
- `master-template/01-identity-and-rules/context.md`
- `master-template/01-identity-and-rules/taste-anchors/README.md`
- `master-template/02-domain-knowledge/context.md`
- `master-template/04-work-sessions/STATE.md`
- `master-template/04-work-sessions/questions.md`
- `master-template/04-work-sessions/questions-archive.md`
- `master-template/04-work-sessions/session-00-template/envelope.md`
- `master-template/04-work-sessions/session-00-template/critique.md`

- **If all 13 exist:** proceed to step A.
- **If any are missing:** stop and report which files are missing. Do not invent them.

### A. Copy byte-exact template files from `master-template/`
Copy these 11 files verbatim from `D:\Games\mech-slasher\master-template/` into the project root (using minimal targeted edits only where Step B directs):
- `master-template/scripts/verify-closure.py` → `scripts/verify-closure.py`
- `master-template/01-identity-and-rules/context.md` → `01-identity-and-rules/context.md`
- `master-template/01-identity-and-rules/taste-anchors/README.md` → `01-identity-and-rules/taste-anchors/README.md`
- `master-template/02-domain-knowledge/context.md` → `02-domain-knowledge/context.md`
- `master-template/04-work-sessions/STATE.md` → `04-work-sessions/STATE.md`
- `master-template/04-work-sessions/questions.md` → `04-work-sessions/questions.md`
- `master-template/04-work-sessions/questions-archive.md` → `04-work-sessions/questions-archive.md`
- `master-template/04-work-sessions/session-00-template/envelope.md` → `04-work-sessions/session-00-template/envelope.md`
- `master-template/04-work-sessions/session-00-template/critique.md` → `04-work-sessions/session-00-template/critique.md`

**Additive-upgrade overrides (confirmed by the user on 2026-12-24):**
- **Do NOT overwrite `AGENTS.md`** with `master-template/AGENTS.md`. The existing 14-line `AGENTS.md` is already the real map. Upgrade it **in place** with minimal targeted edits (keep `<= 60` lines): preserve the existing Workflow & Token Rules and `index-map.md` / `docs/<domain>/context.md` routing, and add (1) directory routing for `01-identity-and-rules/`, `02-domain-knowledge/`, `03-entities-and-state/`, `04-work-sessions/`, `05-outputs-and-packets/`, `scripts/verify-closure.py`; (2) `Envelope Mode (Default)` and `Quick Task Bypass Mode` (isolated single-file edits only; stop and report for promotion past 3 file edits); (3) hard mandates to read `04-work-sessions/STATE.md` and `04-work-sessions/questions.md` before starting, cap `context.md` at 80 lines, stop at the Envelope's Turn Budget, and stop on its Stop Condition; (4) the mandatory session closure block (`BECAUSE` / `N/A` never omitted) and `python scripts/verify-closure.py`.
- **Leave `CLAUDE.md`, `GEMINI.md`, `START_HERE.md` untouched** — they already contain single-line pointers to `AGENTS.md`. `master-template/` versions remain as canonical references only.
- **Do NOT move or rewrite** `index-map.md`, `docs/`, `js/`, `audio/`, `index.html`, `style.css`, or `README.md`.

### B. Populate copied files with domain-specific additions
Start from the files copied in Step A (preserving their existing Context Lifecycle headers) and append:
- `01-identity-and-rules/context.md`:
  - Add `## Project Identity`: MECH SLASHER — zero-stutter 120 Hz VSync browser rhythm-slasher; 22 ES modules, 5-phase road map COMPLETE at `834aabae`, pre-v1.0 playtest pending; `AGENTS.md` + `index-map.md` + `docs/<domain>/context.md` are the domain routing map.
  - Add `## Harness Primitives Available`: `read`, `write`, `edit`, `glob`, `grep`, `shell` (`node --check`, `python`, `git`, `npx serve`), `browser` (45 tools incl. preview), `subagent`, `execute` (Code Mode), `webfetch`, `websearch`, `image generate`, `opencode` MCP resource listing. **Absent:** Gmail/email connector. Use `browser` + local server for playtest; `git` CLI for release only with explicit human approval.
  - Add `## Quality Bar`: copy verbatim from `04-work-sessions/session-00-bootstrap/taste-anchor-request.md` (user CONFIRMED on 2026-12-24).
- `02-domain-knowledge/context.md`:
  - Add `## Domain Rules`: domain context files live in `docs/core/context.md` (frozen geometry & VSync pipeline), `docs/combat/context.md` (waves, bosses, upgrades), `docs/render-audio/context.md` (`HUD_LAYOUT`, audio mix), `docs/ui-meta/context.md` (Hangar, Gacha, save data); `index-map.md` is the authoritative file-level Catalog; `docs/roadmap.md` and `docs/sessions/log.md` hold roadmap and playtest state. Read only the domain `context.md` required by the task.
- `03-entities-and-state/entity-map.md`: schema, categories, lookup rules for mechs, bosses, roguelite upgrades, audio/HUD entities.
- `03-entities-and-state/entity-tracker.csv`: domain-specific header row.
- `03-entities-and-state/records/`: one stub `.md` per initial entity with schema headers (do not invent facts, stats, or records not grounded in `js/config.js`, `docs/`, or the handoff).
- `04-work-sessions/STATE.md`:
  - Update `Current Phase` to `Phase 1 — Bootstrap & Architecture` (then set to `Session 01 — Pre-v1.0 End-to-End Playtest` once bootstrap verification passes).
  - Update `Recommended Next Task` to `Execute 04-work-sessions/session-01/envelope.md (Cycle 1 -> Cycle 3+ playtest and v1.0 release prep; no code edits, no tag/push without approval)`.

### C. Route Day-One artifacts & playbook
- Copy the uploaded `The Folder Method — Complete Operational Playbook (v4.2).md` from `C:\Users\Mendoza\AppData\Local\Temp\opencode\uploads\msg_2a438fbba0012r0NXVI5Pejdgq\` into `01-identity-and-rules/playbook-v4.2.md`.
- Confirm the six Day-One artifacts are in `04-work-sessions/session-00-bootstrap/`: `folder-tree.md`, `mapping-report.md`, `gap-questions.md`, `taste-anchor-request.md`, `first-envelope.md`, `bootstrap-prompt.md`.
- Confirm `04-work-sessions/session-01/envelope.md` exists and matches `first-envelope.md`.

### D. Create domain-specific folders
Create these additional folders from `04-work-sessions/session-00-bootstrap/folder-tree.md`:
- `01-identity-and-rules/taste-anchors/`
- `02-domain-knowledge/`
- `03-entities-and-state/records/`
- `04-work-sessions/session-00-template/`
- `05-outputs-and-packets/`
- `scripts/`

### E. Verify Git state (DO NOT initialize or commit)
The repository already exists at `834aabae` on `main` with a clean working tree before this bootstrap. Run `git status --short` and report the untracked/modified files. **Do NOT run `git init`, `git add`, `git commit`, `git tag`, or `git push`** — commits, the `v1.0` tag, and pushes require explicit human approval.

### F. Verify and report
Run and print:
- Directory tree (`tree` or equivalent)
- `git status --short`
- `python scripts/verify-closure.py --quick` (should pass with no warnings and output `GATE 2 CHECK PASSED.`; `--quick` skips Envelope-aware Output Path checks because `master-template/` and the six bootstrap artifacts are Orchestrator-written and untracked)
- Any deviations from this specification and why

### Stop Condition
If `master-template/` or any of the 13 required template files are missing after step 0, or a path is ambiguous, stop and report instead of inventing files. Do not start `04-work-sessions/session-01/envelope.md` execution until the user confirms the created folder tree.
