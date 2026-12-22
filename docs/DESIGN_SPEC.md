# Remove Silence — Design Spec

How the app looks and behaves, layout **A · Classic NLE** (DECISIONS #5); an NLE is a non-linear editor, such as
Premiere Pro or DaVinci Resolve. Every UI change follows this spec; to change it, edit this file first, get approval,
then build. What the app does is in [PLAN.md](PLAN.md).

## 1. Principles

1. **Clarity over decoration.** Plain Tailwind and Radix, with no gradients, glows, or motion beyond 150 ms state fades.
2. **The timeline is the product.** Silence must be identifiable in under a second, in either theme.
3. **Live feedback.** Moving a slider updates the regions immediately, with no "Analyze" button for waveform mode.
4. **Nothing destructive without undo.** Every edit can be undone.
5. **Mobile-first, responsive.** One codebase. Layouts adapt; features do not disappear on phones.

## 2. Color

- **No purple or indigo accents.** The Default theme uses green on gray. Ported themes (§3) use their own palettes, but
  their accent is always taken from the palette's green, blue, teal or orange, never its purple.
- Neutrals: Tailwind **`slate`** in light mode and **`neutral`** (pure gray, no blue tint) in dark mode.
- All colors are CSS variables (base tokens: `--background`, `--foreground`, `--muted`, `--muted-foreground`,
  `--border`, `--card`, `--primary`, `--primary-foreground`, `--ring`), plus app tokens: `--wave`, `--wave-unplayed`,
  `--wave-silent`, `--silence` and the meter's `--meter-low`, `--meter-mid`, `--meter-high` and `--meter-clip`.
  `app/globals.css` derives the rest from these: `--silence-background`, `--playhead`, `--sound-edge`, `--sound-fill`.
- Silence must differ from speech in **lightness and pattern**, not hue alone (color-blind safe):
  the waveform is saturated or dark where someone speaks and pale inside a silence, and the silence region has a
  tinted fill plus solid edges. The selected region gets a 2 px ring in `--ring` plus trim handles.
- Color-blind check: a unit test simulates protanopia, deuteranopia and tritanopia (Machado 2009, full severity) on
  every theme and requires these OKLab lightness gaps under normal vision and all three: speech and silent waveform
  ≥ 0.15; the silence edge and its fill ≥ 0.12; the selection ring and both the lane and the silence fill ≥ 0.15; the
  silence fill and the lane ≥ 0.02 (just visible, since the edges and the pale waveform carry the meaning). Every new
  color that carries meaning joins the test.
- Contrast: body text ≥ 4.5:1, large text and UI glyphs ≥ 3:1, checked in both themes. White text only on accents that
  pass (for example emerald-700, teal-700, blue-600).

| Token | Light | Dark |
|---|---|---|
| `--background` / `--card` | slate-50 `#f8fafc` / white | neutral-950 `#0a0a0a` / neutral-900 `#171717` |
| `--border` / `--muted` | slate-200 / slate-100 | neutral-800 `#262626` / neutral-800 |
| `--foreground` / `--muted-foreground` | slate-900 / slate-600 | neutral-100 `#f5f5f5` / neutral-400 `#a3a3a3` |
| `--primary` (white text) | emerald-700 `#047857` | emerald-700 `#047857` |
| `--ring` | emerald-700 | emerald-400 `#34d399` |
| `--wave` / `--wave-silent` | slate-500 / slate-300 | neutral-400 / neutral-700 `#404040` |
| `--silence` (edges; the fill is 16% of it) | rose-600 `#e11d48` | rose-400 `#fb7185` |
| `--playhead` (the foreground) | slate-900 | neutral-100 |
| `--meter-low` / `--meter-mid` / `--meter-high` | `#1b8c64` / `#c5a437` / `#c43837` (OKLab lightness 0.57 / 0.73 / 0.55) | `#50ad85` / `#ddbe5e` / `#e35652` (OKLab lightness 0.68 / 0.81 / 0.64) |
| `--meter-clip` | red-600 `#dc2626` | red-500 `#ef4444` |

## 3. Theme

Independent settings, all in the **Settings menu** (gear button in the header) and persisted to localStorage:

1. **Appearance**: System (follows `prefers-color-scheme`) / Light / Dark. The moon/sun button in the header is a quick
   toggle between Light and Dark.
2. **Theme**: one of 10 palette families, each with a light and a dark variant: Default · Everforest · Gruvbox ·
   Catppuccin (Latte/Mocha) · Nord · One Half · Rosé Pine (Dawn/Main) · Windows-like · macOS-like · Ubuntu-like. The
   OS-like themes copy only the general palette feel, with no logos, fonts or trademarked assets. In the Settings menu
   it's one row, `Theme Default ● ● ● ›`: the name, then its swatches, so the swatches and arrow stay put whichever
   theme is chosen; it opens the list beside it. In the phone's Settings sheet the list opens in place instead, with `‹
   Theme` to go back.
3. **Playback**: Follow while playing (Scroll at ¾ / Fixed playhead / Off), Hover playhead (off), Scrub audio (on),
   Tape-style pitch (off; hint `Shuttling and scrubbing change pitch with speed, like tape.`), Volume meter (on).
   Snapping and Skip silences are toggles in the timeline and transport, where they're used, not in this menu.

Rules:
- A theme is **only a token set**. It is applied as `data-theme="<id>"` plus a `.dark` class on `<html>`, plus `.light`
  for a forced light one. `buildThemeCss` writes each theme's §2 tokens for light, for dark, and for a system set to
  dark. Components never know which theme is active.
- Theme definitions live as typed, readonly data in `lib/theme/themes.ts` (id, label, light tokens, dark tokens). The
  CSS is written from that data, so the menu swatches and the CSS can't drift apart.
- No flash on load: a tiny inline script (CSP-hashed) in `<head>` sets `data-theme` and `.light` or `.dark` before first
  paint.
- Every token set must pass the §2 contrast rules. A unit test computes WCAG ratios for each theme × variant
  (text/background, muted/background, accentOn/accent, silence edge/track), and the build fails if one doesn't pass.
  Where a theme's native color fails, we use the nearest darker or lighter shade from the same palette.
- Video stage stays black in every theme. An audio-only file uses the theme's muted surface instead, with its waveform
  in theme colors.

## 4. Typography

- UI font: **Inter** (`next/font`, self-hosted, so it works offline). Sizes: 12 / 13 / 14 / 15 / 16 px. Weights 400, 500
  and 600 only.
- Timecode and numeric inputs: **JetBrains Mono**, tabular. Main TC is 20–24 px semibold (18 px on mobile).
- **Page heading,** on the empty screen only (§8): 24 px semibold, centered, 32 px line height. The one size above
  16 px, because it titles the whole screen.
- Hierarchy, three levels, each clearly different from the next:
  - **Titles** of panels and dialogs (Detection, Keyboard shortcuts): 16 px semibold.
  - **Section headings** inside menus and lists (Appearance, Follow while playing, Export video, File, Playback):
    12 px semibold, uppercase, slightly tracked, muted, 8 px above and 4 px below, aligned with the row text.
  - **Rows and labels:** 14 px regular. Helper text under a row or slider: 12 px muted.

## 5. Spacing and shape

- 4 px grid. Panel padding 16–20 px (12 px on mobile). Gaps between controls 8 / 12 / 16 px.
- Radius: 6 px for inputs and small buttons, 8–10 px for buttons and cards, 12 px for app frames, 16 px for top corners
  of mobile sheets.
- Borders are 1 px `--border`. Shadows only on floating layers (menus and sheets).
- Nothing shifts unless the person expects it (opening a panel or a list): a value that changes length goes after
  fixed parts, never before them, and controls keep their place whatever they show.
- Motion only explains something appearing or disappearing: a fade of 150 ms at most (drawers and sheets keep their
  200 ms slide). Anything dragged (the playhead, trim handles, the timeline's height, the window) follows the pointer
  exactly and never animates. Reduced motion turns every fade and slide off.
- A panel that scrolls does so inside its padding: the scroll area is inset from the border on every side, so
  text is never seen cut off by a visible edge.
- Timeline regions have square corners and a 1 px edge on every side. The sound between silences has square corners
  and a 1 px edge too (the muted foreground mixed 60% into the card), with a 4% foreground fill, so the track reads
  as one continuous waveform. Only the selected item gets the 2 px outline, drawn above every region edge and inside
  its box, so it's never covered or clipped.

## 6. Icons

- **lucide-react**, 16 px in desktop toolbars and 18 px on mobile, `stroke-width: 2`.
- Icon-only buttons, and text buttons too terse to explain themselves (Speed's `1×`), always have `aria-label` and a
  tooltip on desktop (`ButtonTooltip`, also for menu triggers). It opens on hover or on Tab, never when a menu or
  popover hands focus back as it closes.
- Core set: Settings (gear), Scissors (cut), Download (export), Upload (open), Play/Pause, Repeat (loop), SkipForward
  (skip silences), Volume2/VolumeX (volume and mute), ChevronLeft/ChevronRight (silence stepper), Undo2/Redo2, Trash2
  (delete), ZoomIn/ZoomOut, Moon/Sun, Film (empty video).

## 7. Responsive behavior (mandatory)

| Breakpoint | Layout |
|---|---|
| `< 640px` (phone) | Single column: header → viewer (takes the remaining height, picture letterboxed) → timeline. Detection is a **drawer** over the viewer, closed by default (see the rule below the table). |
| `640–1023px` (tablet) | Video and timeline full width. Same drawer as phones, 320 px wide from the right. |
| `≥ 1024px` (desktop) | Header · video + transport (left) · Detection sidebar 320 px (right) · timeline full width at the bottom. |

- **It's an app, not a page.** The layout fills the window exactly at every size and never scrolls as a page: the
  timeline keeps its height, the viewer takes the rest, and a panel that needs more room (Detection on a short
  window) scrolls inside itself. An e2e test checks several window sizes.
- **One Detection toggle at every size**, in the same place in the header (panel icon, `Show/Hide detection settings`),
  once a file is open; the empty screen has none, since there's nothing to detect yet.
  On large screens it collapses the column (the viewer widens), open by default. Below 1024 px the same panel slides
  in over the viewer from the right (200 ms, none with reduced motion), closed by default: 320 px wide on tablets and
  covering the whole viewer on phones, never half of it; the viewer keeps its size and the timeline stays visible
  and unchanged, so slider changes show on it live. No tabs and no layout that rearranges as the window narrows.
- **Resizing never wobbles:** dragging the window's edge moves nothing but what has to. Toolbars never wrap as the
  width changes (each is one row from tablet up; phones have their own layout), text that changes length keeps a fixed
  width, and canvases redraw in the same frame as the layout, so nothing jitters.
- No horizontal page scroll at 320 px. Only the timeline scrolls horizontally inside its own box.
- **Touch targets ≥ 44×44 px** on touch devices (`@media (pointer: coarse)`). Slider thumbs are 22 px with a 44 px hit
  area.
- Timeline on touch: tap a region to select it. Drag its edge handles (8 px visible, 32 px hit area) to trim. Pinch or
  `ctrl+wheel` to zoom. On phones the zoom buttons are hidden so the toolbar stays one row; pinch zooms. Two-finger pan
  scrolls. Hold a finger still on a sound for 400 ms, then drag, to draw a silence; a plain drag still pans.
- Mobile shows the same features. Export opens as a bottom sheet instead of a dropdown: `Export video` and `Export
  audio` with their hints, then `Export to editor ›`, which opens the editors (and an audio file's frame rate) in
  place, since the whole menu is too long for one screen. Choosing a format closes the sheet and starts it.
- The header is 60 px tall at every size, its 1 px bottom edge included: touch screens keep 8 px around their 44 px
  buttons, and with a mouse the 32 px buttons sit centered in the same height, so it never changes with the device.
- On mobile, the header keeps only the filename, Undo and Export (icon). Redo, the light/dark toggle and Settings move
  to an overflow menu, and the Settings menu opens as a bottom sheet: full width with a rounded top, at most 85% of the
  screen high and scrolling inside, `Settings` with ✕ at the top, then the menu's sections as 44 px rows. ✕, Esc or a
  tap on the dimmed page closes it, and so does dragging the grab bar down, as on iOS: past a third of the sheet or with
  a quick flick it slides away, otherwise it springs back. Opening it puts focus on the sheet itself, so no focus ring
  lights up on touch.

## 8. Components

Hand-written wrappers on Radix primitives (dropdown menu, dialog, popover, tooltip) in `components/ui/`, plus our own
`BottomSheet`, `SliderField`, `ProgressBar` and `InlineAlert`. Only what's used is added.

The interface's text isn't selectable, so a stray drag never paints it in the browser's selection color. Text fields,
the file name and error messages stay selectable, to copy.

### Slider + numeric input
Label left, numeric input and unit right, track below. The input accepts typing, ↑/↓ steps, and ⇧ for ×10. Values are
clamped and validated. Ranges: Threshold −80…0 dB (step 0.5), Pre head and Post tail 0…48 frames, Minimum to strip 1…240
frames. Defaults: Threshold −40 dB, Pre head 3, Post tail 5, Minimum to strip 12 frames. Detection reruns on every
change once the audio is loaded; the panel ends with the result (`3 silences found`, or the §13 messages when none are
found).

### Fade audio at cuts
After Minimum to strip, before the result: one checkbox, `Fade audio at cuts`, on by default, with the hint `Smooths
each cut in exports so it never clicks.` The whole row is the target (32 px tall, 44 px on touch). The fade is always 4
frames per cut, the shortest Final Cut accepts (PLAN §5), so there's no length to choose. It shapes exports only, so it
reruns nothing, isn't part of Undo or of presets (they hold the four detection sliders), and is remembered per browser
like the playback settings. A 1 px rule (`border-t border-border`) follows it, ending the settings, and the result
lines below sit 4 px apart as their own block.

### Detection presets
Save and recall the four slider settings, at the top of the Detection panel:
- **Preset** select: `Default` (the defaults above), then the saved presets by name. It shows `Custom` whenever the
  sliders match none of them. Choosing one sets all four sliders at once, as one change that Undo reverts, and reruns
  detection like moving a slider.
- **Save as…** opens an inline name field (1–40 characters) with Save and Cancel; Enter saves, Esc cancels. Saving
  under a name that exists asks inline: `Replace “Podcast”?` with Replace / Cancel. At most 20 presets; at the limit
  Save explains that one must be deleted first.
- **Delete** (trash icon, shown for a saved preset): asks inline, `Delete “Podcast”?` with Delete / Cancel. The
  sliders keep their values (the select then shows `Custom` unless they match another preset).
- **Storage**: localStorage under a versioned key, checked on load: entries without a valid name or values are
  dropped, values are clamped to the slider ranges, duplicate names keep the first. Unreadable storage means no saved
  presets, never an error.

### Control sizes and spacing
One scale for every toolbar, so controls line up and nothing touches:
- **Height:** every control is 32 px (`h-8`/`size-8`), 44 px on touch screens. Toggles are icon buttons, their name in
  the tooltip.
- **Text:** control labels are 14 px (`text-sm`), toggle labels `font-medium`; counts use tabular numbers.
- **Spacing:** 8 px between every control in a toolbar (transport, timeline toolbar, header), the same as the
  Detection panel's controls; a 1 px divider between groups keeps 8 px on each side. The header's icons close up
  to 4 px on phones, where the file name needs the room.
- **Groups with a border** (the silence stepper) use small icon buttons (28 px, 40 px on touch) inset 1 px inside the
  border, so a hover or focus background never touches the edge.
- **Menu rows** (Settings, Export, More and their submenus): 32 px tall (44 px on touch), 8 px side padding,
  6 px radius, inside the menu's 4 px inset, so every hover background has the same width and shape. A row with a
  helper line grows to fit. Grouped controls inside a menu (the Appearance segments) line up with the rows' hover
  background and keep 4 px from the next row, so two highlights never touch.
- **Pressed toggles** fill with the primary color and its foreground; so do show/hide buttons while their panel shows
  (the Detection settings button).

### Transport and silence stepper
- Transport, in groups split by dividers: Play/Pause · **Loop** (a toggle, off by default and remembered: at the end,
  playback starts again from the top instead of stopping) | a **Skip silences** icon toggle (SkipForward; on by
  default, remembered; when on, playback jumps over the silences) · the silence stepper |
  **Speed** · **Volume**, then the timecode on the right. No frame-step buttons: on a phone ‹ › read as "next
  silence", and ←/→ step frames. Go to start and end are Home and End on the keyboard, not buttons.
- **Speed:** a bordered text button showing the speed (`1×`), filled while its menu is open. The menu, headed
  `Playback speed`, offers 0.5×, 0.75×, 1× (`Normal`), 1.25×, 1.5×, 1.75× and 2×. Forward playback keeps its pitch.
  Remembered per browser. J and L start from the chosen speed and step up the shuttle ladder from there.
- **Volume** (playback only; exports never change): a speaker button after Speed opens a popover with a vertical
  slider, the level under it (`80%`) and the mute toggle at the bottom; remembered per browser. The button crosses out
  while muted or at 0. Phones, which have volume buttons and no room in the row, get only the mute (below); so do
  iPhone and iPad Safari, which ignore a media element's volume.
  Applies to the video element and the tape (scrub and reverse).
- **Mute** is one toggle (`Mute`, also the M key): at the bottom of the volume popover; in the speaker button's place
  where volume can't be set (iPhone and iPad Safari); and on a phone at the right end of the second row. Muted, it
  crosses out and fills with the primary color like every pressed toggle; with the volume slider at 0 it does the same,
  and a press brings back the level the drag to 0 started from (25% if it was at 25%), remembered with the volume,
  instead of muting; the name stays the same and its pressed state says it's on, as screen readers expect of a toggle.
  Not remembered, so a reload never starts silent without a reason on screen.
- The transport is one row from tablet up and never wraps. Phones always have two rows: Play · Loop · Speed ·
  timecode, then Skip silences · stepper · Mute.
- The timecode shows the file's length after it (`/ 00:01:29:20`, smaller and muted) only when the whole row fits with
  it; a narrower row (a phone, a small tablet, a touch screen beside the Detection sidebar) shows the playing timecode
  alone. It's never split onto a second line.
- Silence stepper: a separate pill after a divider, `‹ 2/3 ›` at every width, sized for its largest count so stepping
  never changes its width, kept apart from playback the way NLEs keep
  marker navigation apart. The arrows jump the playhead to the start of the previous or next silence.
  The number is the silence under the playhead, otherwise the next one ahead.
- It appears once detection has found silences and is hidden before that, never shown disabled. Each arrow disables
  only past the first or last silence.

### Timecode
Timecode never drifts: lengths and positions come from exact counts (decoded samples for audio, the video track's frames
for video), never from a container's duration or the browser's estimate. The same file always shows the same timecode,
and it matches what an NLE sees on import. Format `HH:MM:SS:FF`, or `HH:MM:SS;FF` for drop-frame. An audio-only file has
no frames, so it shows a DAW-style clock instead, `H:MM:SS.hh` (hundredths after a dot, like Pro Tools' Min:Secs or
Logic's Time), everywhere a timecode appears. Clicking the main TC turns it into an input so you can jump to a typed TC
(planned, #28).

### Timeline
- Ruler on top, 32 px tall: 12 px major ticks with 11 px TC labels, 6 px minor ticks, in the label color at 60% so
  they read against the panel, and label density that adapts to zoom. The labels' step (1 s, 2 s, 5 s…) changes to a
  sparser one once labels would sit under 96 px apart, but to a denser one only once they'd sit 192 px apart, so a
  small resize or zoom keeps the same labels. The ruler has its own canvas, repainted on every frame of a resize, so
  its labels never stretch.
- One track: waveform drawn on `<canvas>` with region overlays on top as DOM elements (accessible, focusable). The
  waveform is one continuous filled shape, the way editors and DAWs draw audio: each device pixel shows the lowest and
  highest point of the audio under it, mirrored around the center line, so a word's start and end can be seen. The shape
  always reaches the center line: zoomed in to single waves it stays filled rather than becoming a thin line, and it
  thins gradually as you zoom, never switching style. The audio-only stage draws the same shape.
- Playhead: 2 px `--playhead` line with a downward triangle on the ruler, the same marker as on the audio-only stage.
  It stays inside the track at the last frame (no scrollbar). Click or drag the ruler to scrub. On touch, a drag on
  the ruler or on the line (a 32 px strip, under trim handles) always moves the playhead, never scrolls the zoomed
  timeline; a drag elsewhere on the track scrolls it. With **Scrub audio**
  on (the default), dragging plays the audio under the playhead at the drag's speed and direction, at normal pitch,
  landing on the playhead whenever the hand stops (DECISIONS #129), and each frame step (← →, ⇧← ⇧→) plays the frame it
  lands on, forward at normal speed, or 40 ms in an audio file. Audio never plays on hover.
- Selection: clicking a silence or a sound selects it and moves the playhead to the click, snapped like the ruler (⇧
  for no snap), so Split or add acts where you clicked. Trim handles and keyboard selection leave the playhead where
  it is. Clicking anywhere on the track that isn't a region, a sound, a handle or a toolbar control clears the
  selection. Clicking or dragging the ruler moves the playhead and keeps the selection. Selecting never moves the
  layout.
- **Toolbar:** one row at every width. On the left, a `Timeline` heading styled like Detection's, then the channel
  badge and, for a file with several audio tracks, the track badge; phones show one badge alone. While something is
  selected, a divider follows, then its name and range (`Silence 5 00:00:19:22 – 00:00:23:13`; the name alone on touch
  screens, neither on phones). On the right, the tools, from what acts on one spot to the whole timeline, then the
  view: Delete · Split or add · Snapping · Zoom out · Zoom in · Zoom to fit. Delete is
  always there, disabled until something is selected, and its name says what it does (`Delete marker`, `Mark as
  silent`). No track heading (the timeline only ever has one track) and no mute, which is in the volume popover.
- **Zoom in and out** (the buttons, `=` and `−`) keep the playhead on the same pixel while it's in view. Scrolled away
  from it, they zoom around the middle of the view instead, so the part being looked at stays put and the view never
  jumps back to the playhead. Ctrl+scroll and pinch zoom around the pointer or the fingers.
- Follow while playing (zoomed in): **Scroll at ¾** (default) moves the playhead to ¾ of the view, then scrolls the
  timeline under it; **Fixed playhead** keeps it centered from the start; **Off** never scrolls. Scrolling by hand
  during playback pauses following until the next play.
- **Hover playhead** (off by default): a thin second line that follows the mouse with its timecode, visual only.
  Never on touch.
- **Snapping** (on by default; a magnet toggle beside zoom, filled with the primary color while on, like every
  pressed toggle button): dragging the playhead or a trim handle snaps to region edges within 8 px; holding ⇧
  ignores snapping for that drag.
- Region states: normal (tint + solid edges), selected (ring + handles), hover (slightly stronger tint).
- Trim handles sit centered on the edges of the selected silence or sound. On the file's first or last frame, the
  fitted timeline lets the handle bleed over the track's border; zoomed in, the track scrolls, so the edge clips it. A
  handle never makes the track wider or moves the ruler. On a stretch narrower than two handles, each handle's grab
  area stops at its middle, so a press goes to the nearer edge.
- Trimming never overlaps: a silence's edge stops at the next silence and at the file's ends, and on release the two
  join. A sound's handles move the silence beside it, the mirror of a silence's: widening the sound trims that
  silence, narrowing it grows the silence. Each drag stops where the silence or the sound reaches nothing; on release
  an emptied silence goes and its two sounds become one, and an emptied sound goes and its two silences become one.
  At the file's start or end, dragging a sound's outer edge inward creates a silence, kept like an added one. The
  waveform dims under a silence as the drag moves.
- The sound between two regions can be selected too, named `Sound n`; Delete (`Mark as silent`) marks its whole range
  for removal, for a pop or noise burst detection missed. It joins the silences on either side into one region.
- Drag on a sound to draw a silence over part of it: past 3 px of movement a silence grows from the press, in whole
  frames, snapped to the playhead like a trim (⇧ for no snap), with the moving edge's timecode above it. It stays on
  that sound, stopping at the silences on either side, and joins one it touches on release. Release selects it and is
  one undo step; Esc cancels. A press that moves less than 3 px is a click. Nothing under the pointer lights up while
  drawing.
- A region added (Add silent region), drawn or marked silent is yours: it stays when a slider changes, while detected
  silences are found again and merge with it where they overlap. Trims and deleted markers on detected silences reset
  with a slider change, and Undo brings them back. There are no clips: nothing is cut on the timeline, and every
  export cuts every region out.
- Channels: a `Mono` / `Stereo` badge after the `Timeline` heading; stereo draws two lanes (L above R), 3+ channels
  one mixed lane badged `6 ch · shown mixed`. Regions and the playhead span all lanes.
  Every lane is at least 64 px tall (stereo: two), on every screen, so the waveform reads as a waveform on a phone.
- **Audio track:** a file with several audio tracks gets a second badge after the channel badge, saying which one is
  used (always the first). It's information only, not a button. A file with one track shows no badge.
  - From 1024 px: `Audio track 1 of 2`, then ` · Camera mic` when the file names the track. The badge is at most 240 px
    wide; a longer name is cut short, and hovering shows it whole. A recorder's placeholder name (`SoundHandler`)
    isn't shown.
  - Tablets: `Track 1 of 2`, without the name.
  - Phones: `Track 1/2`, in place of the channel badge.
  - Screen readers hear `Audio track 1 of 2` at every width.
- **Resize:** drag the gap above the timeline (a short grip shows in it, `row-resize` cursor) to make the timeline
  taller or shorter; the viewer takes the rest. The timeline never goes below its minimum (the lanes' 64 px), and the
  picture (or an audio file's waveform) keeps at least 120 px with the transport below it whole, on every screen. Where
  Detection sits beside the viewer (wide screens), the timeline stops where the Detection panel would end just below the
  Threshold field's note ("Quieter than this counts as silence."), with the panel's own padding, so the main detection
  control always stays in view. Double-click the grip, or press Home on it, to go back to the default height. The grip
  is focusable (`Resize timeline`); ↑ and ↓ resize by 16 px. The height is remembered as a share of the workspace, so it
  carries between screens. On touch its hit area is 24 px tall, on every width.
- **Split or add** (one button, key B): it follows the playhead, during playback too, and B always acts on the frame
  under the playhead. The two icons share one rounded square, so a switch reads as the same button.
  - **On a silence:** `Split region` (lucide `Columns2`). It splits the silence in two at the start of the frame on
    screen and selects the half after the split; each half selects, trims and deletes on its own, and the two touch,
    each with its own edge. Where two halves meet, it joins them and selects the whole.
  - **Over sound:** `Add silent region` (lucide `SquarePlus`). It adds a region half a second long from the playhead:
    half the frame rate, rounded down (12 frames at 23.976, 24 and 25 fps, 15 at 29.97 and 30), or 50 hundredths in
    an audio file. It joins any region it reaches and stops at the file's end.
  - **While playing,** the button switches only after the playhead has stayed on the other side for 150 ms, so Skip
    silences' brief landings never flash it, and it never shows as disabled. **When paused,** on a silence's first
    frame there's nothing to split: `Split region (nothing to split here)`, disabled, and B does nothing. The very end
    of the file counts as the last silence's right edge, the same; after a last sound it's `Add silent region (nothing
    to add here)`, disabled.
- Keyboard: see §11.

### Volume meter
A peak meter at the timeline's right edge, so you can see how loud the file is and when it drops under the threshold.
Only a meter: no fader, no mixer. Why it behaves as it does: DECISIONS #127.
- **Where:** a column after the ruler and lanes at every width, with a 1 px left edge (`--border`) and square corners,
  as far from the track as the panel's padding (16 px, 12 px on phones), so the track has the same space each side:
  84 px wide, 60 px on phones. Its bars run the lanes' height, and it stays put when the timeline is resized; it never
  moves or hides with the window's width. The **Volume meter** checkbox in Settings › Playback (on by default) hides
  it, and the lanes take its width.
- **Bars:** two, L and R, 12 px wide and 16 px apart; on phones 8 px wide and 10 px apart. A mono file, or a mix of
  three or more channels, drives both bars, as it plays through both speakers (as in Resolve, Premiere and Final Cut
  Pro, whose main meters show the output). Zones: `--meter-low` below −18 dB, `--meter-mid` from −18 to −6,
  `--meter-high` above −6. The unlit part of each zone is its color at 13%, so the zone edges always show. The bar rises
  at once and falls from full scale to the floor in 1.5 s (about 20 dB in 0.43 s), quick enough to drop between words;
  when playback stops, the peak hold clears at once.
- **Scale:** −60 to 0 dBFS on the IEC 60268-18 deflection (more room near the top). Labels in 9 px mono, label color:
  0, −6, −12, −18, −24, −30, −40, −50, −60 when the bars are 230 px or taller; 0, −6, −18, −40, −60 below that.
- **Threshold:** a 1.5 px `--ring` line across the bars at the detection threshold, its label in `--ring`; it follows
  the slider. `Threshold` is written under the bars when there's room.
- **Peak hold:** a 2 px line at the highest peak of the last 2 s, in its zone's color.
- **Peak numbers:** above each bar, the held peak to one decimal (`−7.4`), or in whole decibels on phones (`−7`), in
  9 px mono, label color, in a fixed width.
  `—` below −60. When a peak clips (−0.1 dBFS or above), the number and a 4 px clip light above the bar turn
  `--meter-clip`, and stay so for 2 s after the last clip.
- **Data:** the analysis peaks for each channel (5 ms buckets of the 16 kHz audio), read at the playhead while the media
  plays: playback, J reverse, scrubbing and a frame step's audio. When playback stops, the bars fall to the floor and
  the peak hold clears (see Bars); a jump that plays nothing leaves the meter at rest (DECISIONS #127). It shows the
  file's own level, so the volume slider doesn't move it; while muted the whole meter is drawn at 40% opacity and moves
  just as it does unmuted, as it does while dragging with Scrub audio off. Drawn in one animation loop, with no React
  render per frame.
- **States:** before the peaks arrive, the empty scale; with no audio track, no meter (§13).
- **Colors in every theme:** each theme's own green, yellow and red, muted (chroma × 0.7 on dark, × 0.75 on light,
  red × 0.85) and set to fixed lightness so the zones differ for color-blind eyes, not by hue alone: 0.68 / 0.81 /
  0.64 on dark, 0.57 / 0.73 / 0.55 on light. The clip warning is the theme's full red, at least 3:1 on the card.

### Empty, loading and error states
- Empty: only the header (the theme and Settings buttons, even on a phone; no Undo, Redo, Export or Detection until
  a file is open) and the upload panel, centered in the workspace, at most 560 px wide. The page heading
  "Find and remove silences in audio and video", then 16 px below it the drop zone (upload icon, "Drop an audio or
  video file", button "Choose file", accepted formats line). The whole workspace accepts a dropped file, and the
  panel's dashed edge highlights while one is dragged over. No editor panels or placeholder notes; the editor's
  layout appears once, when the file is ready.
- Loading: inside the same panel, which keeps its size, one progress bar across numbered steps (the number lighter):
  `1/2 Uploading interview.mov…`, then `2/2 Preparing audio…`, which readies the sound for scrubbing and reverse
  play. When a playback copy is needed it's step 2 of 3 (§10). **Cancel** on any step closes the file and returns to
  the empty drop zone with no error; opening another file or closing also cancels a running upload, so an older
  upload can never finish over a newer one. If the audio can't be prepared, the file opens anyway. **Cancel** sits
  right under the bar and any note goes below it, so nothing moves from step to step, and it's one button throughout,
  so a press as the step changes still counts.
- Errors: inline alert with plain cause and fix ("No audio stream found in this file").

## 9. Accessibility

Real buttons and labels, visible focus rings (`--ring`), `aria-live` for stats changes, reduced-motion respected, every
control reachable by keyboard, and region overlays announced as "Silence 5, 01:05:30:12 to 01:05:44:20, will be
removed". Sliders show the same `--ring` as every other control, drawn inside their edges so a panel's scroll area never
clips it. A control's spoken name contains its visible text, so voice control can say what's on screen: a shortcut cell
showing the key caps `Ctrl` `O` is named `Open file: Ctrl O`. The main screens (empty, a file open with a selection, the
Export and Settings menus, the shortcut editor, light and dark, and the phone layout) pass an axe audit in the e2e suite
(`accessibility.spec.ts`).

## 10. Copy

Short, sentence case, NLE vocabulary ("Split region", "Pre head", "Post tail", "Minimum to strip"). No exclamation
marks.

**Playback copy progress.** Shown when ffmpeg can read a file but this browser can't play it, when its sound and
picture start a frame or more apart, when a video stores no length, or when it marks another audio track to play
first. The copy is made automatically, with no prompt. A video whose keyframes are far apart gets its copy in the
background instead, with nothing shown: the workspace opens at once and playback moves to the copy at the next skip
or pause. Once toasts exist (#175), a toast says when it's ready.
- In the stage, in the upload notice's style: `Making a playback copy…`, the progress bar with its percent, one line
  `This browser can't play ProRes 422 HQ video.` (or `This video's sound and picture start at different times.`, or
  `This video's length is missing.`, or `This video has another audio track set to play first.`) and `Cancel`.
- **Steps.** When a copy will follow, the load has three steps: `1/3 Uploading interview.mov…`,
  `2/3 Making a playback copy…` and `3/3 Preparing audio…`. The upload notice adds `This browser can't play this
  video, so a playback copy follows.` One bar runs across all the steps, an equal share each, without moving, and the
  percent counts the whole load. The viewer keeps the panel color with a dashed edge until the video is ready, then
  turns black.
- Whether a copy will follow is guessed before upload by opening the picked file's header in a hidden video element.
  Audio and playable video have two steps (§8). The server still decides; after a wrong guess, the copy and the
  audio show without a number, so the count is never wrong.
- While it runs, the upload screen stays; header, transport, timeline and detection open together when it's done,
  with no toast. Cancel returns to the drop zone, as on every step. On failure the workspace opens and the viewer
  offers `Try again`; once open, it stays open and edits are kept, and Cancel stops only the copy.
- Failure text: `The playback copy couldn't be made. Your original file wasn't changed.` with `Try again`. Detection
  and export still work.

**Export menu.** Three groups of plain buttons, named for what people know, never for file types:
- `Export video`: `Same as source` (`Same format as your file.`), `MP4` (`Smaller file that plays almost anywhere.`),
  `QuickTime` (`Larger file for editing. Opens in every major editor.`).
- `Export audio`: `WAV` (`Uncompressed audio.`), `MP3` (`Plays almost anywhere.`), `Ogg` (`Smaller audio file.`).
- `Export to editor`: `Adobe Premiere Pro`, `Final Cut Pro`, `Other editors` (`Resolve and more`). No file
  types in the menu (FCP7 XML, FCPXML, .otio); the downloaded file's extension says it. DaVinci Resolve
  and the rest open Other editors' OpenTimelineIO. The hint names only editors whose import we've checked.
- **Split button.** Before any export the header has one `Export` button that opens the menu. After one, it becomes
  a split button: the main part says what it repeats (`Export MP4`, `Export to Final Cut`) and runs it again; the arrow
  (`More export options`) opens the menu. The choice is remembered per browser; a remembered DaVinci Resolve or Avid
  choice becomes Other editors. The main part is wide enough for the
  longest label, so changing formats never moves the header's other buttons. Phones keep the one icon button. Ctrl+E
  (⌘E on a Mac) opens the menu.
- **Nothing left, nothing to export.** When every part of the file is marked as silence (the Detection panel says
  `Removes everything: nothing would be left`), the Export button is disabled, both parts of the split button
  included, and Ctrl+E does nothing; hovering it says `Nothing would be left to export`. The same happens
  when there's no silence to remove (none found, or every marker deleted), since the export would be the file unchanged;
  hovering it says `No silence to remove`.
- Audio-only files show `Export audio` and `Export to editor` only; an audio file has no frame rate, so `Export to
  editor` starts with `Frame rate ›` (23.976, 24, 25, 29.97, 30, 50, 60; 29.97 by default, remembered), and each
  kept stretch is rounded outward to whole frames. A Broadcast Wave file's time reference sets the timeline's start;
  otherwise it starts at zero. Video files keep their own rate, with no choice.
- **Every export removes the silences.** Every region is cut out, the ones you added included. Only a file with no
  silences exports whole.

**Unreadable formats.** For formats ffmpeg can't open, such as Blackmagic RAW:
`interview.braw can't be opened here. Blackmagic RAW needs Blackmagic's own software. Export a ProRes or H.264 copy
from DaVinci Resolve, then add that file.` RED R3D reads the same with `RED R3D needs RED's own software` and
`from REDCINE-X PRO or DaVinci Resolve`. The file picker lists `.braw` and `.r3d` so these files reach the message, and
it appears before any upload.

## 11. Keyboard shortcuts

On Linux and Windows the modifier is Ctrl; on macOS it is ⌘. Shortcuts are ignored while a text or number input has
focus (Esc leaves the input). **A bound key always wins over the focused control**, as in Resolve: Space plays and
pauses even when a button has focus, and a user who binds Enter or Tab gets that action instead of a button press or
focus moving. A key bound to nothing keeps its browser behavior, so with the defaults Enter presses buttons and Tab
moves focus. Three places keep their own keys: text fields, sliders (their arrows, Home, End, Page Up/Down, since the
defaults bind the arrows) and open menus or dialogs. The audio-only waveform isn't one of them: it's the playhead, so
the playback keys move it. The `?` key opens the **shortcut editor** (§12). These are the defaults; every one can be
reassigned. Bindings live in one pure table (`lib/shortcuts/defaultKeymap.ts`) so the editor and the key handler never
drift apart.

| Area | Key | Action |
|---|---|---|
| File | Ctrl+O | Open file |
| | Ctrl+E | Open the export menu |
| Playback | Space | Play / pause |
| | J / K / L | Shuttle reverse / stop / forward (each press again speeds up in quarters to 2×, then 3× and 4×: 1.25×, 1.5×, 1.75×, 2×, 3×, 4×, at normal pitch like a video player; Tape-style pitch in Settings makes faster speeds raise the pitch instead). Reverse plays the audio genuinely backward |
| | Shift+J / Shift+L | Slow shuttle reverse / forward at 0.5× |
| | M | Mute / unmute playback |
| | ← / → | Step 1 frame back / forward |
| | Shift+← / Shift+→ | Step 1 second back / forward |
| | Home / End | Go to start / end |
| | ↑ | Jump to next edge (where a silence starts or ends, and the very end of the file) |
| | ↓ | Jump to previous edge |
| | S | Toggle "Skip silences" |
| Regions | Tab / Shift+Tab | Select and focus the next / previous silence or sound, scrolling it into view (built in; a shortcut bound to Tab wins) |
| | Esc | Clear selection (built in, not reassignable) |
| | Delete / Backspace | Delete the selected region's marker (that audio stays), or mark the selected sound as silent |
| | [ / ] | Nudge selected region's start edge −1 / +1 frame |
| | Shift+[ / Shift+] | Nudge selected region's end edge −1 / +1 frame |
| | Alt + any nudge | Nudge by 10 frames instead of 1 (follows the nudge bindings) |
| Edit | B | Split the silence under the playhead, or add a half-second silent region over sound (on a split, join the halves) |
| | Ctrl+Z | Undo |
| | Ctrl+Shift+Z / Ctrl+Y | Redo |
| View | = / − | Zoom timeline in / out at the playhead, or the middle when it's out of view (also Ctrl+scroll, pinch on touch) |
| | Shift+Z | Zoom to fit the whole file |
| Help | ? | Open the shortcut editor |

## 12. Shortcut editor

Opened from **Settings → Keyboard shortcuts…** or with `?`. A dialog (full-screen sheet below 640 px).

**Layout**: title + close · search field (matches action names and key names) + "Reset all" · a table with columns
Action / Shortcut / reset, grouped by area as in §11 · a footer with a one-line hint and "Done".

**Reassigning**
1. Click (or Enter on) a shortcut cell. The row enters **recording**: dashed `--ring` border, light accent row tint,
   "Press keys…". The keys show live as you press them.
2. On key-up of a complete combo (at least one non-modifier key):
   - **Free**: saved immediately. The row shows "· changed" and a reset button.
   - **Already used**: an inline alert under the row, "S is already used by “Skip silences”", with **Replace** (assigns
     it here and leaves the other action unassigned) or **Cancel**. Nothing changes until you choose.
   - **Reserved**: rejected inline with the reason (see below).
3. **Esc** cancels recording. **Backspace** (with no modifiers) clears the binding, which shows "Not set".
   Clicking elsewhere cancels.
- An action may have **up to 2 bindings** (for example Redo: Ctrl+Shift+Z and Ctrl+Y). Recording replaces the one you
  clicked; a small "+" adds a second one.
- While the editor is open, all global shortcuts are suspended, so pressing a key never triggers an action behind the
  dialog.

**Rules**
- **Reserved, never assignable**: modifier-only presses, Esc, and combos the browser doesn't let pages override (Ctrl+W,
  Ctrl+T, Ctrl+N, Ctrl+Shift+T/N/W, Ctrl+Tab, F11). Ctrl+R, Ctrl+L, Ctrl+P and F5 are allowed but warn first.
- **Normalized format**: `Ctrl+Alt+Shift+Meta+Key`, in that fixed order. Letters and digits use the typed character
  (layout aware). Punctuation and named keys use the physical `KeyboardEvent.code` (for example `BracketLeft`), so
  Shift+[ works on every layout. Labels are shown with OS-appropriate names and arrow glyphs.
- **Storage**: only the differences from the defaults are saved (localStorage, versioned key). On load they're validated
  with zod: unknown actions, malformed combos or new conflicts are dropped, falling back to that action's default. A
  corrupt store quietly falls back to the defaults (the app has no toasts).
- **Reset**: per row (reset icon, only when changed) and "Reset all" (asks to confirm inline: "Reset every shortcut to
  its default?").
- Touch-only devices: the editor is still reachable (read-only list) with a note that a hardware keyboard is needed to
  record.

**Accessibility**: the recording cell announces "Recording shortcut for Zoom to fit. Press keys, Escape to cancel" via
`aria-live`. Conflicts use `role="alert"`. The whole dialog works by keyboard.

## 13. Resilience and default states

- **Never show broken values.** All numbers and times go through safe formatters in `lib/format` (`formatTimecode`,
  `formatDuration`, `formatAudioClock`). Invalid input (NaN, Infinity, negative, missing) renders a placeholder:
  `--:--:--:--` for timecode and `—` for other values.
- **Default states, never blank or broken panels:**

| Situation | What the user sees |
|---|---|
| No media loaded | Only the header and the upload panel (§8): the page heading, "Drop an audio or video file", a "Choose file" button, accepted formats |
| Audio-only file | The stage switches to the theme's muted surface and shows the file's waveform in theme colors (`--wave-unplayed`, which is `--wave` unless a theme's wave and accent share a hue), the played part in the accent, with a playhead (the timeline's downward triangle, no round knob) that follows playback. The waveform is the seek bar: click or tap to jump, drag to scrub, and playback carries on if it was running; the playback keys (§11) move it as they do everywhere else ("Reading audio…" while it loads; a music icon with "Audio only" if it can't be drawn) |
| Video with no audio track | A dialog: "This video has no sound", "There’s nothing to find silences in. Slow-motion clips often record no sound.", with Close and Choose another file (which opens the file picker). Other unreadable files keep the short line under the drop zone |
| Media still loading / analyzing | Progress bar with the current step; controls disabled, not hidden |
| No silence found | Timeline shows the waveform plus "No silence found. Try raising the threshold." |
| Whole file is silent | "No speech found. Try lowering the threshold." |
| ffmpeg not installed | Full-page notice: "ffmpeg wasn't found. Install it and restart the app." with the one command, `pnpm setup:system`, and a link to ffmpeg.org. Shown only when `/api/health` clearly says ffmpeg is missing; a failed check leaves the app usable |
| Export fails | In the header: "The export couldn’t be made." with "Try again". Details go to the server log, not the screen |
| Unknown error | Section-level error boundary: "Something went wrong in the timeline." with "Try again" |

- **Messages are short and human.** One sentence with cause and next step. Raw errors are mapped to known messages
  (`lib/errors/errorMessages.ts`). Anything unmapped shows the generic message, never the raw string.
- **Error boundaries per region** (video, timeline, detection panel, export) so one failure doesn't blank the whole app.
