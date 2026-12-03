---
name: stats
description: Show the project's numbers in a simple grid - size, tests, commits, pull requests, issues, releases, and time spent estimated from commit times. Read-only. Use when the user asks how big the project is, how long it took, or types /stats.
---

# Project stats

**Read-only: this skill never changes anything.** Keep it cheap: counts from git and GitHub, no test runs, no reading
whole files.

## 1. Gather

In as few commands as possible:

- **Size:** `git ls-files` grouped by top folder (`app`, `components`, `lib`, `workers`, `scripts`, `tests`, `docs`),
  with file and line counts (`wc -l`); source files apart from test files.
- **Tests:** count `it(` and `test(` calls in `tests/unit` and `tests/e2e` (counted, not run).
- **Commits:** total on `main`, and by type from the subject (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`,
  `perf`); merges counted apart.
- **GitHub:** pull requests merged; issues open and closed (`gh issue list --state all --json state`); releases and
  the latest tag; open milestones with their progress.
- **Decisions:** the number of `## <n>.` entries in `docs/DECISIONS.md`.
- **Time:** first and last commit dates, and active days (distinct commit dates).
  - **Hours, estimated:** sort commit times; a gap over 2 hours starts a new session; each session counts from its
    first to its last commit plus 30 minutes. Say it's an estimate from commit times, not a timesheet.

## 2. Show

One compact grid per group (Size, Tests, History, GitHub, Time), numbers right-aligned, no commentary beyond a
one-line headline (for example, "453 source files, 966 tests, 11 days").

End with: "For your Claude usage and plan limits, type `/usage`." A skill can't run built-in commands or see plan
limits.
