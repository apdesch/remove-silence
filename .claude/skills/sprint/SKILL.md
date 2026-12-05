---
name: sprint
description: Plan the week's sprint - review the last one, a short retro, then a goal and the week's issues from the current milestone, sized to the last sprint's pace. Changes the board only after the user approves. Use at the start of each week, or when the user types /sprint.
---

# Plan the sprint

A sprint is one week, Monday to Sunday, on the board's Sprint field (DECISIONS #121). Milestones still say what
ships; a sprint says what gets done this week. Nothing changes until the user approves the plan.

## 1. Read

In as few commands as possible:
- `pnpm --silent board --dry-run`: the running or next sprint, open work from an earlier sprint, and the queue.
- The last sprint's issues and their state: `gh project item-list 1 --owner @me --format json --limit 200`,
  filtered to the last sprint's title.
- What shipped in its dates: `gh pr list --state merged --search "merged:<start>..<end>"`, and any release.
- The current milestone's open issues (the first ROADMAP milestone with open issues) and Internal's.
- The ROADMAP's Current sprint section: last week's goal and retro.

## 2. Review the last sprint

- **Goal:** met, partly met or missed, in one line.
- **Shipped:** merged pull requests and closed issues, one line each; releases.
- **Carried over:** each open issue, with why in a few words (blocked, bigger than sized, a decision waiting).
- **Pace:** issues closed, against issues planned.

## 3. Retro

Three short bullets at most: what went well, what to change, and the one change to try this week. Ask the user to
add or correct them.

## 4. Plan this sprint

- **Goal:** one line a person outside the team understands ("Cuts never click").
- **Issues:** carried-over work first, unless the user drops it, then the current milestone's in priority order,
  plus Internal work the week needs. About last sprint's pace: don't plan more than was closed, unless the user
  asks.
- **Order:** the order they'll be worked, top first. Note anything marked discuss first: it needs a decision before
  its work starts.

## 5. Show and ask

Show the review, the retro and the plan in one short screen, then ask to approve, change or drop items.

## 6. Apply, after approval

- `pnpm sprint <issue>…` puts each issue in the running sprint (`--next` before it starts, at the weekend).
- `pnpm card <issue> "Up next"` for each, then order Up next to match the plan; `pnpm board` sets the priorities.
- Issues dropped from the sprint go back to Ready, their sprint cleared in the board.
- ROADMAP's Current sprint section: replace it with the sprint's name and dates, goal, issues, and the retro's
  change to try; it's a doc change, so show its diff and commit it with `/commit`.
- Report the sprint line `pnpm board` prints, and offer to start the top issue.
