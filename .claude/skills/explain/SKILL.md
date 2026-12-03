---
name: explain
description: Walk through how one part of the app works - the files involved, how data moves, and why it's built that way - so the user understands the code rather than treating it as a black box. Read-only. Use when the user asks how something works or types /explain.
argument-hint: <the part to explain, e.g. "timeline trimming" or "how reverse audio plays">
---

# Explain a part of the app

**Read-only: this skill never changes anything.** The goal is understanding, at the user's pace.

## 1. Find it

- Start from `docs/CODE_MAP.md` and the matching doc section (SYSTEM_DESIGN, TIMELINE, REVERSE_PLAYBACK, DESIGN_SPEC),
  then search the code. Read the few files that carry the logic, not every file that mentions it.
- If the part is big, say how you'll split it and explain one piece at a time.

## 2. Explain

In this order, in plain words:

1. **What it does** for the person using the app, in one or two sentences.
2. **The path through the code:** the files in the order the work happens, one line each, as clickable
   `path:line` references (a component, its hook, the pure function in `lib/`, the route, ffmpeg).
3. **How data moves:** a small `/flow` chart when more than three parts are involved.
4. **The key piece:** the one function that matters most, with its few important lines quoted and walked through.
   For timing code, show the exact arithmetic with a real example (frames, samples, the rate).
5. **Why it's built this way:** the DECISIONS entries behind it, linked by number, and what was considered instead.
6. **Where it's tested:** the unit and e2e tests that pin it.

## 3. Close

Ask whether to go deeper on one part, explain a neighboring part, or stop. Offer `/design` if a question turns into
an idea for a change.
