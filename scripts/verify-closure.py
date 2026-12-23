#!/usr/bin/env python3
"""Deterministic Gate 2 (Closure) & Gate 3 (Consolidation Threshold) Checker.

v2.9.1 — Adds:
  - Output Path check: files modified by git diff must be a subset of the
    files listed in the most recent Envelope's `Output Path` (wildcards via
    fnmatch, closure artifacts exempted).
  - Turn Budget presence check: the Envelope must declare a Turn Budget
    field (schema validation; turn-count enforcement is harness-dependent
    and remains a human check).
  - context.md REVIEW flag: any context.md modification emits a REVIEW
    warning so the human confirms the closure block records a BECAUSE
    reason (not N/A). The script cannot read the closure block text (the
    Agent prints it to stdout, not to disk); automatic cross-checking is
    a v2.10 candidate.

What this script does NOT verify (human review remains the final gate):
  - Whether the BECAUSE reason is real or matches what the human asked for.
  - Whether the encoded rule actually matches the critique.
  - Whether the Agent's turn count stayed within the Turn Budget.
  - Whether the Orchestrator's declared Output Path is semantically
    appropriate for the Goal (the script checks conformity, not
    correctness; Gate 1 review is the compensating control).
"""

import fnmatch
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def count_lines(path: Path) -> int:
    return len(path.read_text(encoding="utf-8").splitlines())


def run_git(args: list[str]) -> str:
    res = subprocess.run(
        ["git", *args], cwd=ROOT, capture_output=True, text=True, check=False
    )
    return res.stdout.strip()


def latest_envelope() -> Path | None:
    """Return the most recent session-XX/envelope.md, or None if none exist."""
    sessions = sorted(
        (ROOT / "04-work-sessions").glob("session-*/envelope.md"),
        key=lambda p: p.parent.name,
    )
    return sessions[-1] if sessions else None


FIELD_RE_CACHE: dict[str, re.Pattern] = {}


def _field_regex(field: str) -> re.Pattern:
    """Regex for a `- **Field**: value` line, tolerant of LLM format drift.

    Accepts case-insensitive field names, optional bold markers, and either
    ASCII `:` or fullwidth `：` as the delimiter.
    """
    if field not in FIELD_RE_CACHE:
        FIELD_RE_CACHE[field] = re.compile(
            rf"^\s*-\s*\*{{0,2}}\s*{re.escape(field)}\s*\*{{0,2}}\s*[:：]\s*(.+)$",
            re.MULTILINE | re.IGNORECASE,
        )
    return FIELD_RE_CACHE[field]


def parse_output_paths(envelope_text: str) -> list[str]:
    """Extract path-like tokens from the Envelope's Output Path line."""
    m = _field_regex("Output Path").search(envelope_text)
    if not m:
        return []
    backticked = re.findall(r"`([^`]+)`", m.group(1))
    if backticked:
        return [p.strip() for p in backticked]
    return [t for t in re.split(r"[,\s]+", m.group(1)) if "/" in t]


def parse_turn_budget(envelope_text: str) -> str | None:
    m = _field_regex("Turn Budget").search(envelope_text)
    return m.group(1).strip() if m else None


def is_closure_artifact(path: str) -> bool:
    """True if path is a closure output exempt from the Output Path check.

    Closure artifacts are mandated by the Envelope's "Closure Required" block
    even though they are not deliverables. `endswith` is used for
    entity-tracker.csv because `git status --short` can emit paths with `./`
    prefixes or platform-specific separators — equality would silently fail.
    """
    return (
        path.startswith("04-work-sessions/")
        or path.startswith("scripts/")
        or path.endswith("/context.md")
        or path.endswith("entity-tracker.csv")
    )


def matches(declared: str, changed_path: str) -> bool:
    """True if changed_path is covered by declared Output Path.

    Wildcards use fnmatch: note that fnmatch's `*` matches `/`, so
    `records/*` also matches `records/boss-01/phase-1.md` (recursive).
    The schema's documented example is `records/*.md` (non-recursive);
    if you want non-recursive `*` behaviour, declare `records/*.md`
    explicitly rather than `records/*`.
    """
    declared = declared.strip().rstrip("/")
    if any(ch in declared for ch in ("*", "?", "[")):
        return fnmatch.fnmatch(changed_path, declared)
    return changed_path == declared or changed_path.startswith(declared + "/")


def main() -> int:
    quick_mode = "--quick" in sys.argv
    errors: list[str] = []
    warnings: list[str] = []

    # 1. Check AGENTS.md line cap (Target <= 60, Hard ceiling <= 150)
    agents = ROOT / "AGENTS.md"
    if not agents.exists():
        errors.append("FAIL: AGENTS.md is missing.")
    else:
        lines = count_lines(agents)
        if lines > 150:
            errors.append(f"FAIL: AGENTS.md is {lines} lines (hard ceiling: 150).")
        elif lines > 60:
            warnings.append(f"WARN: AGENTS.md is {lines} lines (recommended: <= 60).")

    # 2. Check all context.md files (Consolidation >= 70, Hard cap <= 80)
    for ctx in sorted(ROOT.rglob("context.md")):
        rel = ctx.relative_to(ROOT).as_posix()
        lines = count_lines(ctx)
        if lines > 80:
            errors.append(f"FAIL: {rel} is {lines} lines (hard cap: 80).")
        elif lines >= 70:
            warnings.append(
                f"GATE 3 TRIGGER: {rel} is {lines} lines (>= 70). Run rule consolidation."
            )

    # 3. Check STATE.md existence and 30-line cap
    state = ROOT / "04-work-sessions" / "STATE.md"
    if not state.exists():
        errors.append("FAIL: 04-work-sessions/STATE.md is missing.")
    else:
        lines = count_lines(state)
        if lines > 30:
            errors.append(f"FAIL: STATE.md is {lines} lines (hard cap: 30).")

    # 4. Check questions.md entry count (> 15 triggers archive split)
    questions = ROOT / "04-work-sessions" / "questions.md"
    if not questions.exists():
        errors.append("FAIL: 04-work-sessions/questions.md is missing.")
    else:
        text = questions.read_text(encoding="utf-8")
        entries = len(re.findall(r"^## Session\s+", text, flags=re.MULTILINE))
        if entries > 15:
            warnings.append(
                f"GATE 3 TRIGGER: questions.md has {entries} entries (> 15). "
                "Archive oldest entries to questions-archive.md."
            )

    # 5. Git working tree + Envelope-aware checks
    changed: set[str] = set()
    if not (ROOT / ".git").exists():
        warnings.append("WARN: Not a Git repository. Run `git init` for diff tracking.")
    else:
        status = run_git(["status", "--short"])
        diff_files = run_git(["diff", "--name-only"]).splitlines()
        staged_files = run_git(["diff", "--cached", "--name-only"]).splitlines()
        untracked = run_git(["ls-files", "--others", "--exclude-standard"]).splitlines()
        changed = set(diff_files + staged_files + untracked)

        if "04-work-sessions/STATE.md" not in changed:
            warnings.append(
                "WARN: 04-work-sessions/STATE.md has no uncommitted changes this session."
            )
        # Note: This warning is expected noise on Envelope Mode sessions where the
        # Agent legitimately logged "Appended questions.md: N/A — routine task".
        if not quick_mode and "04-work-sessions/questions.md" not in changed:
            warnings.append(
                "WARN: 04-work-sessions/questions.md was not updated "
                "(expected if N/A — routine task, or pass --quick)."
            )

        # 5a. context.md modification → REVIEW flag
        ctx_changed = {p for p in changed if p.endswith("/context.md")}
        if ctx_changed:
            for p in sorted(ctx_changed):
                warnings.append(
                    f"REVIEW: {p} was modified — confirm the Agent's closure "
                    "block records a BECAUSE reason (not N/A)."
                )

        # 5b. Envelope-aware checks (skipped in --quick)
        if not quick_mode:
            env = latest_envelope()
            if env is None:
                warnings.append(
                    "WARN: No Envelope found under 04-work-sessions/session-*/envelope.md."
                )
            else:
                env_text = env.read_text(encoding="utf-8")
                out_paths = parse_output_paths(env_text)
                tb = parse_turn_budget(env_text)

                if tb is None:
                    warnings.append(
                        f"WARN: {env.relative_to(ROOT).as_posix()} has no "
                        "'- **Turn Budget**' field."
                    )

                if out_paths:
                    outside = [
                        c
                        for c in sorted(changed)
                        if not is_closure_artifact(c)
                        and not any(matches(d, c) for d in out_paths)
                    ]
                    if outside:
                        warnings.append(
                            "WARN: Files modified outside Output Path: "
                            + ", ".join(outside)
                        )

        print("=== GIT STATUS (--short) ===")
        print(status if status else "(clean working tree)")
        print()

    if warnings:
        print("=== WARNINGS / GATE 3 TRIGGERS ===")
        for w in warnings:
            print(f"  - {w}")
        print()

    if errors:
        print("=== GATE 2 FAILURES ===")
        for e in errors:
            print(f"  - {e}")
        return 1

    print("GATE 2 CHECK PASSED.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
