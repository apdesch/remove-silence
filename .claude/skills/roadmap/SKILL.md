---
name: roadmap
description: Show where the project stands on docs/ROADMAP.md, read-only. Lists the phase, sprint, day and branch, the task in progress, and every task left on the roadmap. Use when the user types /roadmap or asks what's next, what's left, or where we are.
---

# Where we are on the roadmap

Read-only: don't edit, commit or start any task. Keep it cheap: no tests, no reading whole files.

## Steps

1. **Git state**, in one command:
   `git branch --show-current; git status --short | wc -l; git log --oneline main..HEAD | wc -l`
   The branch is named `sprint<N>/<day>-<topic>`, which gives the sprint and the day.

2. **Roadmap outline.** Get only the headings and top-level bullets, not the whole file:
   `grep -n -E "^## |^### |^- " docs/ROADMAP.md`
   Stop at `## Phase 2 backlog`. Sprints 1–6 (and the postmortem) are Phase 1; the backlog is Phase 2, as GitHub
   issues. Finished sprints are marked `(done)` in their heading, with one line per day: skip them. In the open
   sprint, each top-level bullet is one planned commit or task. The postmortem's bullets are discussion topics: count
   them as one entry, `Postmortem discussion`. If an entry is too short to understand, read just its lines.

3. **What's done.** Get the commit subjects once: `git log --all --format=%s`. A roadmap entry is done when:
   - it says `(done` in its text, or
   - a commit subject matches its planned subject (the backtick part), or clearly does the same thing.
   If you can't tell, list it as left and add `(maybe: <commit subject>)`. Never guess it done.

4. **The current task** is the first entry left in the branch's day. If that day is all done, say so and name the
   next day's first entry.

## Report

Short, in this shape, US English:

```
**Phase 1 · Sprint 4 · Mon (overflow): polish**
Branch `sprint4/mon-spacing-audit`: 12 commits ahead of main, 0 files uncommitted.

**Now:** `fix: accessibility and polish from review`

**Left on the roadmap**
Sprint 4 · Mon (overflow)
- `test(e2e): cover edge cases and mobile flows`
- …
- Sprint review: import the NLE exports, then /security-review and /code-review, then merge.
Sprint 5 · Mon: Repository and CI
- …
```

- One line per entry: its planned subject, or a few words for a task without one. Keep each day's heading.
- Put a one-line note on an entry only if it's blocked or waiting (stashed, needs the user's go-ahead, discuss
  first).
- End with one line: how many entries are left in all, and how many open issues the Phase 2 backlog holds
  (`gh issue list --state open --limit 200 --json number --jq length`). Don't list the backlog unless asked.
