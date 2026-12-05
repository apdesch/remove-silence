---
name: standup
description: The morning standup - what shipped since the last working day, where the sprint stands, what's waiting on the user, and a plan for today, then start the top issue once the user approves. Read-only until then. Use at the start of a day, or when the user types /standup or asks for an overview and a plan for today.
---

# Morning standup

Read-only until the user approves the plan. Keep it cheap: no tests, no builds, no reading whole files.

## 1. Read

In as few commands as possible:
- **Git:** `git branch --show-current; git status --short | wc -l; git log --oneline @{u}..HEAD 2>/dev/null | wc -l`,
  then `git pull --ff-only` on `main` if the tree is clean.
- **Board:** `pnpm --silent board --dry-run`: the sprint line, open work from an earlier sprint, corrections it would
  make, and the queue.
- **Since the last working day** (Friday on a Monday): merged pull requests
  (`gh pr list --state merged --search "merged:>=<date>"`), closed issues, and releases (`gh release list --limit 3`).
- **Open pull requests** and their checks: `gh pr list --state open --json number,title,statusCheckRollup`.
- **The top issue:** its body, and only the doc sections and code it touches, enough to plan the day.

## 2. Report

One short screen, in this shape:

```
**Sprint 7 · Cuts never click** (Dec 7–13): 1 of 3 done, 4 days left
`main` clean · board matches

**Yesterday:** #115 standup skill merged · v1.2.0 released
**Waiting on you:** #6 design session (discuss first) · PR #120 green, ready to merge
**Today:** #4 Audio fades at cuts
1. Settings row and its storage
2. Fades in the export filter, with exact-sample tests
3. The volume dip in preview playback
4. /qa, then the pull request
**Open question:** the fade's default length, recommend 5 ms
```

- **Waiting on you:** decisions, discuss-first issues near the top, pull requests ready to merge, uncommitted work.
- **Today:** the top of the queue, in steps that each end in something checkable; docs to change first (PLAN,
  DESIGN_SPEC) come first. A UI feature's first step is a mockup, not code.
- **Open questions:** only those that change the work, each with a recommendation.
- Report every correction `pnpm board --dry-run` printed, and work left from an earlier sprint.

## 3. Ask, then start

Ask whether to approve the plan, change it, or work on something else. On approval:
- `pnpm board`, then create the issue's branch (`gh issue develop <n> --name <branch> --base main --checkout`) and
  `pnpm card <n> "In progress"`.
- Start with the plan's first step; doc changes are shown for approval before any code.
