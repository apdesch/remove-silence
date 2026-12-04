---
name: backlog
description: File an idea, request or open discussion in the Phase 2 backlog (GitHub issues), written in the house style, then show it for approval before filing. Use when the user types /backlog <idea> or asks to put something in the backlog.
argument-hint: <idea or discussion to add>
---

# Add to the backlog

The idea to add: **$ARGUMENTS**

If that's empty, ask in one line what to add and stop.

## Steps

1. **Search the backlog.** The backlog is the repository's open GitHub issues:
   `gh issue list --state open --search "<a few keywords>" --json number,title`.

2. **Check for a match.** If an issue already covers the idea, add the new detail as a comment on it instead of filing
   a second one, and say which issue you extended.

3. **Check it fits, then that it belongs there.** First, in scope or out (`/design` step 1): an idea outside the
   app's job is named out of scope with its DECISIONS entry, and filed only if the user still wants to discuss
   changing the scope, as a "(discuss first)" issue with no milestone. Then, if the idea is a bug in something
   already built, or work the current milestone plans, say so in one line and ask whether it goes into the current
   milestone instead. Otherwise carry on.

4. **Write the issue** with the same sections as the feature form (`.github/ISSUE_TEMPLATE/feature.yml`), so every
   issue reads the same way when it's triaged. For a bug, use the bug form's sections instead (Summary, Steps to
   reproduce, Expected, Actual, Severity, Environment).
   - **Title:** a short name for the idea; add `(discuss first)` when it needs a decision before it can be built.
   - **Summary:** one or two sentences on what it is and who it's for.
   - **Problem:** what's hard or impossible today, as bullets.
   - **How it works now:** today's behavior; add a `mermaid` flow chart when a flow is involved.
   - **Proposal:** how it would work, as bullets, with a flow chart when it changes a flow.
   - **Work needed:** the pieces to build, one bullet each.
   - **Risks and limits:** bullets.
   - **Project rules:** only the ones it touches (exact timing, playback only, exports never change, spacing rules
     in DESIGN_SPEC §5, security).
   - **Acceptance criteria:** checkable bullets (`- [ ]`).
   - **Open questions:** decisions needed first; leave the section out when there are none.
   - Each bullet starts with a short bold lead when that helps scanning (`- **Speed:** …`). Keep the user's own
     wording where it's clear. Plain sentences, US English.
   - One label: `feature`, `bug`, `performance`, `security`, `chore` or `docs` (two only when both clearly apply).
   - One priority label, `P0` to `P3`: its milestone's priority in the ROADMAP table (`P3` with no milestone).
   - Leave out a section that has nothing to say rather than padding it; small ideas can be Summary, Proposal and
     Acceptance criteria only.

5. **Don't build anything** and don't research beyond what the issue needs to be accurate (a quick look at the
   related code is fine). Backlog items are for later.

6. **Show and ask.** Show the title, label and body, then file it only after the user approves:
   `gh issue create --title "…" --label …,P<n> --body-file <file in the scratchpad>`. Give the user the issue's link.
   Then place its card: `pnpm card <n> Ready` when it has a scheduled milestone, `pnpm card <n> "Up next"` for the
   current one; with no milestone it stays in Backlog.
