---
name: backlog
description: Add an idea, request or open discussion to the Phase 2 backlog in docs/ROADMAP.md, written in the house style, then show it for approval before committing. Use when the user types /backlog <idea> or asks to put something in the backlog.
argument-hint: <idea or discussion to add>
---

# Add to the backlog

The idea to add: **$ARGUMENTS**

If that's empty, ask in one line what to add and stop.

## Steps

1. **Read the backlog.** Read only the `## Phase 2 backlog` section of `docs/ROADMAP.md` (it runs to the end of the
   file), not the whole roadmap.

2. **Check for a match.** If an entry already covers the idea, extend that entry with the new detail instead of
   adding a second one, and say which entry you changed.

3. **Check it belongs there.** If the idea is a bug in something already built, or work the current sprint plans,
   say so in one line and ask whether it goes into today's sprint list instead. Otherwise carry on.

4. **Write the entry**, in the style of the entries already there:
   - A bold title ending in a period, then plain sentences: `**Real waveforms (discuss first).** …`
   - Say what it is and why it matters to the person using the app, in the user's own terms. Keep their wording
     where it's clear. Two to five lines.
   - If it needs a decision before it can be built, add `(discuss first)` to the title and end with
     `To decide: …` naming the open questions.
   - Name a project rule it touches when one does (exact timing, playback only, exports never change, US English,
     the spacing rules in DESIGN_SPEC §5), in a few words.
   - A small idea of a few words can go in the `·`-separated list of small items instead of its own paragraph.
   - Wrap lines at about 116 columns to match the file. US English throughout.

5. **Place it** after the last bold entry above the `·`-separated list of small items, unless it clearly belongs
   next to a related entry.

6. **Don't build anything** and don't research beyond what the entry needs to be accurate (a quick look at the
   related code is fine). Backlog items are for later.

7. **Show and ask.** Show the new or changed entry, then ask to commit it as
   `docs: add <short title> to the backlog`. Commit only after the user approves (CLAUDE.md), never with
   `--no-verify`, ending the message with the session's co-author line. If other work is waiting to be committed,
   commit only `docs/ROADMAP.md`, and only the backlog hunk if that file has other changes.
