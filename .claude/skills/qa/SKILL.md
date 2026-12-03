---
name: qa
description: Check a UI change before showing it - production build, screenshots at phone, tablet and desktop widths, then spacing, hierarchy and layout checked against DESIGN_SPEC. Use before proposing any commit that changes what the app looks like, or when the user types /qa.
argument-hint: <the screens or states to check>
---

# QA a UI change

Run before showing any UI commit. The user approves spacing, type and hierarchy from these screenshots, so check
them first and fix what fails rather than pointing it out.

## 1. Build and start

- `pnpm build`, then `pnpm exec next start -H 127.0.0.1 -p 3200` in the background (a port the e2e run and
  `pnpm dev` don't use). The production build, not dev: dev adds overlays and different timing.
- Use the generated media in `tests/fixtures/generated/` (`pnpm fixtures` if it's empty): `tone-silence.mp4` for
  video, `tone-silence.wav` for audio, `tone-silence-stereo.wav` for two lanes.

## 2. Screenshot

- A Playwright script in the scratchpad (never in the repo), one browser, these viewports:
  - **Desktop** 1440 × 900
  - **Tablet** 820 × 1180, with `hasTouch: true`
  - **Phone** 390 × 844, with `hasTouch: true` and `isMobile: true`
- Each state the change touches, at each width: empty, uploading, a file open, menus and sheets open, long file
  names, error messages. Both light and dark when colors changed.
- Wait on real state (an element, an attribute), never a fixed sleep.
- Open every screenshot and look at it.

## 3. Check

Against DESIGN_SPEC §4 (type), §5 (spacing and shape), §7 (responsive) and §8's control sizes:

- **Gaps:** 8 px between controls in a toolbar; 8 / 12 / 16 px elsewhere on the 4 px grid; panel padding 16–20 px,
  12 px on phones.
- **Sizes:** controls 32 px, 44 px on touch; menu rows 32 px (44 px on touch) inside a 4 px inset.
- **Nothing touches:** hover and focus backgrounds never meet each other or a border.
- **Nothing moves:** text that changes length sits after fixed parts; controls keep their place whatever they show.
- **Hierarchy:** headings read as headings; one text level per role.
- **Overflow:** no clipped text, no horizontal scroll, scroll areas inset inside their padding.
- **Copy:** US English, plain words (no editor jargon without a label), never `NaN`, `undefined` or a raw error.
- **Regions:** square corners, 1 px edges; only the selected one gets the 2 px outline.

## 4. Report

- Fix every failure, then screenshot again.
- Show the user the final screenshots at all three widths (and each state checked), with one line per width saying
  what was checked. Mention anything left that needs their call.
- Stop the server.
