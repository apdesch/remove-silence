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

3. **Check it belongs there.** If the idea is a bug in something already built, or work the current sprint plans,
   say so in one line and ask whether it goes into today's sprint list instead. Otherwise carry on.

4. **Write the issue**, in the style of the issues already there:
   - A short title naming the idea; add `(discuss first)` if it needs a decision before it can be built.
   - The body says what it is and why it matters to the person using the app, in the user's own terms. Keep their
     wording where it's clear. Two to five sentences.
   - If it needs a decision, end with `To decide: …` naming the open questions.
   - Name a project rule it touches when one does (exact timing, playback only, exports never change, US English,
     the spacing rules in DESIGN_SPEC §5), in a few words.
   - One label: `feature`, `bug`, `performance`, `security`, `chore` or `docs` (two only when both clearly apply).
   - US English throughout.

5. **Don't build anything** and don't research beyond what the issue needs to be accurate (a quick look at the
   related code is fine). Backlog items are for later.

6. **Show and ask.** Show the title, label and body, then file it only after the user approves:
   `gh issue create --title "…" --label … --body-file <file in the scratchpad>`. Give the user the issue's link.
