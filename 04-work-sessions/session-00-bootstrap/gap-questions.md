# Genuine Ambiguities — Proposed Defaults & User Decisions

> Per §5 Step 4, only questions with expected benefit > interruption cost are asked. Every question carries a scaffolded default. All three were **CONFIRMED by the user on 2026-12-24**.

## Gap 1 — Tree layout: migrate vs. additive upgrade
- **Question:** Move existing `docs/*/context.md` and `index-map.md` into the canonical `01-…/05-…` tree, or keep the working game layout and add the Folder Method control plane alongside it?
- **Proposed default:** **Additive upgrade** — preserve `AGENTS.md`, `index-map.md`, `docs/`, `js/`, `audio/`, `index.html`, `style.css`; add `01-identity-and-rules/`, `02-domain-knowledge/`, `03-entities-and-state/`, `04-work-sessions/`, `05-outputs-and-packets/`, `scripts/verify-closure.py`, `master-template/`.
- **Why it mattered:** Project is pre-v1.0 on `main` at `834aabae` with 100% roadmap complete and locked geometry/layout invariants; relocating docs would churn routing with zero gameplay benefit.
- **Status:** CONFIRMED (additive).

## Gap 2 — First task ordering
- **Question:** Issue the v1.0 playtest Envelope immediately, or run Session 00 bootstrap first?
- **Proposed default:** **Session 00 bootstrap → Session 01 playtest.** Bootstrap-prompt.md scaffolds the control plane; `04-work-sessions/session-01/envelope.md` then targets the handoff's end-to-end Cycle 1 → Cycle 3+ playtest and `v1.0` release prep.
- **Status:** CONFIRMED (bootstrap first).

## Gap 3 — Taste Gate (Rule 8)
- **Question:** Seed two human exemplars into `01-identity-and-rules/taste-anchors/`, or confirm a blueprint-inferred `## Quality Bar`?
- **Proposed default:** **Confirm the inferred `## Quality Bar`** derived from the handoff's locked invariants and closure style.
- **Status:** CONFIRMED (inferred Quality Bar; full text in `taste-anchor-request.md`).
