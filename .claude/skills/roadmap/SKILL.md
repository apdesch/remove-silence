---
name: roadmap
description: Show where the project stands on docs/ROADMAP.md and its GitHub milestones, read-only. Lists the branch, the current milestone, its open and closed issues, and the releases after it. Use when the user types /roadmap or asks what's next, what's left, or where we are.
---

# Where we are on the roadmap

Read-only: don't edit, commit or start any task. Keep it cheap: no tests, no reading whole files.

## Steps

1. **Git state**, in one command:
   `git branch --show-current; git status --short | wc -l; git log --oneline main..HEAD | wc -l`
   The branch is named `v<version>/<topic>` (a release's milestone) or `internal/<topic>` (the Internal milestone).

2. **Milestones**, in one command:
   `gh api "repos/{owner}/{repo}/milestones?state=open&sort=due_on&per_page=50" --jq '.[] | "\(.number) \(.title) \(.open_issues) open \(.closed_issues) closed"'`
   Their order and goals are the table in `docs/ROADMAP.md` (`grep -n "^| P" docs/ROADMAP.md`).

3. **The queue:** `pnpm --silent board --dry-run` prints what's in progress and Up next top to bottom (the top is
   next), and any card out of place, without changing anything. Show its corrections as a note to sync.

4. **The current milestone** is the branch's; on `main`, the first in the ROADMAP table with open issues (Internal
   counts alongside the next release). List its issues:
   `gh issue list --milestone "<title>" --state all --json number,title,state`

## Report

Short, in this shape, US English:

```
**Milestone 1.1.0 · See and cut** (P1)
Branch `v1.1.0/waveforms`: 3 commits ahead of main, 0 files uncommitted.

**Now:** #5 Real waveforms
**Left in 1.1.0:** #39 Blade tool
**Done in 1.1.0:** none yet
**Internal:** #41, #42 open

**Next releases:** 1.3.0 Quality of life · 1.4.0 Keyboard and selection · 1.5.0 Make it yours · …
```

- One line per issue: its number and title. Note an issue only if it's blocked or waiting (needs the user's go-ahead,
  discuss first).
- End with one line: open issues in all milestones, and how many releases are left before 2.0.0.
