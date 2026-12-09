---
name: qa
description: Check a UI change before showing it - production build, screenshots at phone, tablet and desktop widths, then spacing, hierarchy and layout checked against DESIGN_SPEC, and each new interaction driven step by step with its cursor and frame times measured. Use before proposing any commit that changes what the app looks like, or when the user types /qa.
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

## 3. Exercise it

For each interaction the change adds or alters (a drag, a resize, a scrub, a menu that slides in), screenshots alone
miss what happens during it. At desktop and phone:

- **Before, during, after:** drive it in steps (`page.mouse` down, move halfway, move to the end, up; on the phone,
  pointer events with `pointerType: "touch"`) and screenshot each. The part being moved follows the pointer within
  1 px at every step; nothing else on screen moves.
- **Easy to grab:** hover what's grabbed and read `getComputedStyle(element).cursor` (`ns-resize`, `ew-resize`,
  `grab` or `pointer`, whichever fits), screenshot its hover state, and reach it by Tab to see its focus ring. A
  handle is at least 8 px to grab with a mouse and 44 px on touch, even when it draws thinner.
- **Smooth:** before moving, start a `requestAnimationFrame` loop in the page that records the time between frames;
  drag for about a second in 30 or more steps; then report the longest frame and how many took over 33 ms (two
  frames at 60 Hz). A frame over 50 ms, or more than 3 over 33 ms, fails: find the cause (work on every pointer
  move, a re-render of the whole editor, layout read after write) and fix it.
- **Reduced motion:** with `reducedMotion: "reduce"`, it moves without animating.
- **By hand, when feel matters** (dragging, scrubbing, playback): tell the user what to try and where, `pnpm dev` at
  `http://127.0.0.1:3000`, or `pnpm dev:lan` for a phone (only with their go-ahead, PLAN §6).

## 4. Check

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

## 5. Report

- Fix every failure, then screenshot again.
- Show the user the final screenshots at all three widths (and each state checked), with one line per width saying
  what was checked, and for each interaction its before, during and after shots, cursor, and frame times. Mention
  anything left that needs their call.
- Stop the server.
- Run `/verify-devices` for a change to layout, touch or playback, since `pnpm verify` runs only the device tests
  on the phones.
