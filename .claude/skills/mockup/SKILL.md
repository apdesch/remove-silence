---
name: mockup
description: Make a mockup of a screen or control - ASCII, a working HTML example in the app's theme, or an image - at desktop and phone widths. Never changes the project. Use when the user asks to see a layout or idea, types /mockup, or /design needs one.
argument-hint: <what to mock up, e.g. "the upload screen with a headline">
---

# Make a mockup

**This skill never changes the project's code or docs.** Mockups live in chat or the scratchpad, never in the repo.
Building the real thing is a separate, approved change.

## 1. Ask the format

Unless the user named one, ask (one question, ASCII recommended for a first look):

- **ASCII:** a box drawing in chat. Cheapest; best for layout and order.
- **Working example:** one self-contained HTML file in the scratchpad, clickable where it helps (a menu opens, a
  toggle switches), shown in the browser pane or published as a private artifact for the user to open.
- **Image:** a screenshot of the working example at each width.

## 2. Make it look like the app

- Read only what the mockup touches: the component, DESIGN_SPEC §4 (type), §5 (spacing), §7 (layout), §8
  (controls), §10 (copy).
- **Working example and image:** the Default theme's colors from `lib/theme/themes.ts` as CSS variables (light, and
  dark when colors matter), Inter for text, JetBrains Mono for timecode, lucide icons as inline SVG. No outside
  scripts or fonts; write the CSS by hand.
- Real copy from the app and real example data (a file name, a timecode), never lorem ipsum. US English.
- **Widths:** desktop (1440) and phone (390) at least; tablet (820) when the layout changes there.
- **For a change:** show "now" next to "proposed", so the difference is plain.

## 3. Check and close

- Check it against `/qa`'s list: the 8 px gaps, 32/44 px controls, nothing touching, nothing that moves.
- Show it with a line or two on each choice that needs the user's call.
- Ask whether to change it, add it to an issue, or build it (through the normal flow, after the user says so).
