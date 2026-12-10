# The timeline

How the timeline is built, how its clock and playhead work, and how to read its code. The system design
(`SYSTEM_DESIGN.md`) shows where the timeline sits in the app; this document goes inside it.

## 1. What it is

One track for one file. It shows the waveform, a SMPTE ruler, the silences detection found (as regions you can
select, trim, keep and delete), and a playhead that follows playback. You can zoom and scroll it.

Version 1 deliberately stays with one track: cuts apply to the whole file, so every channel is cut together. How the
track shows a file's channels (mono, stereo, more) is in §10.

## 2. Three units of time

Everything on the timeline is one of three units, and most bugs in timeline code come from mixing them.

| Unit | Used for | Exact? |
|---|---|---|
| **Frames** (integers) | Regions, cuts, ruler ticks, exports, timecode labels | Yes: the source of truth |
| **Seconds** (floats) | The media element's clock (`currentTime`), seeking | Close, but never stored |
| **Pixels** (floats) | Drawing and pointer input | Only meaningful at the current zoom |

The frame rate is the file's own (video) or 100 per second (audio-only), from `getPlaybackTimebase`; audio-only
files show those hundredths as a DAW-style clock (`0:00:12.34`, `formatAudioClock`), never as frame timecode. Conversions:

$$
\text{frame} = \left\lfloor \text{seconds} \times \tfrac{\text{numerator}}{\text{denominator}} + \varepsilon \right\rfloor
\qquad
x = \frac{\text{frame} - \text{firstFrame}}{\text{lastFrame} - \text{firstFrame}} \times \text{viewport width}
$$

Seconds become frames by rounding **down** (the frame on screen is the one that started most recently), after a
nudge of $\varepsilon = 10^{-6}$ so 0.04 s at 25 fps (0.99999… in floating point) lands on frame 1, not 0
(`frameAtSeconds`). Pixels never flow back into stored data except through a frame: a drag converts the pointer to a
frame first, then stores the frame.

## 3. Layers

The track is a stack of layers. Each does one job, and only the top ones take input.

```mermaid
flowchart TB
  subgraph Track["TimelineTrack (relative box)"]
    direction TB
    Toolbar["Zoom toolbar<br/>zoom out · zoom in · fit"]
    subgraph Area["Track area"]
      Canvas["1 · TimelineCanvas<br/>waveform<br/>(viewport-sized, no input)"]
      RulerCanvas["RulerCanvas<br/>ticks and timecodes, 32 px<br/>(repainted every frame)"]
      Lanes["LaneLabels<br/>L and R as text"]
      subgraph Scroll["2 · Scroll layer (overflow-x)"]
        Content["Content box: zoom × 100% wide"]
        Regions["3 · RegionOverlay buttons<br/>select, Tab, Esc"]
        Ruler["4 · Ruler hit area<br/>click or drag to scrub"]
        Playhead["5 · TimelinePlayhead<br/>line + head marker"]
      end
    end
  end
```

- **Why a canvas under everything:** thousands of bars as DOM elements would be slow. One canvas, the size of the
  screen, draws only the frames in view.
- **Why DOM for regions and the playhead:** regions are interactive and must be focusable and announced; the playhead
  moves every frame and a single positioned element is cheaper to move than repainting the canvas.
- **Why the ruler has a canvas of its own:** while the window is resized the waveform's canvas isn't redrawn (§6):
  the browser stretches its last picture, which a waveform hides well and timecodes don't. The ruler is a separate
  32 px canvas that repaints on every frame of a resize, scroll or zoom, reading the view straight from the scroller;
  its few labels and ticks cost well under a millisecond, so it stays sharp and exact. HTML labels in percent were
  tried first: they didn't stretch, but they and the stretched ticks drifted apart during a drag.
- **Why L and R are HTML:** they never move, so text placed once is simplest.
- **The rule (DECISIONS #123):** paint what's dense and nobody touches on a canvas, sized by its cost: a big canvas
  (the waveform) waits for a resize to stop, a small one (the ruler) repaints every frame. HTML for anything you
  click, focus or hear announced, and for a few things that move every frame (one positioned element is cheaper to
  move than a canvas is to repaint).
- **Why a scroll layer above the canvas:** it gives native scrolling (trackpads, scrollbars, two-finger pan) for free.
  Its content box is as wide as the zoom makes the file; regions, the ruler and the playhead are positioned in it as
  percentages, so zooming changes one width instead of recalculating every element.

## 4. Components and who owns what

```mermaid
flowchart TD
  Workspace["MediaWorkspace<br/>owns: analysis worker, detection settings,<br/>timeline document, media element, playback"]
  Workspace --> Timeline["Timeline<br/>loading and error states"]
  Timeline --> TrackC["TimelineTrack<br/>wires hooks and parts together"]
  TrackC --> Hooks["hooks: useTimelineSelection, useSelectionActions,<br/>useRegionTrimDraft, useCutEditing, useRulerScrub,<br/>useSnapping, useTimelineZoom"]
  TrackC --> ToolbarC["TimelineToolbar<br/>TrackSelectionBar · EditControls ·<br/>SnappingToggle · ZoomControls"]
  TrackC --> CanvasC["TimelineCanvas<br/>paints the view"]
  TrackC --> OverlaysC["TrackOverlays<br/>RegionOverlay, ClipOverlay or CutClipOverlay × n"]
  TrackC --> PlayheadC["TimelinePlayhead<br/>reads the clock (useCurrentTime)"]
```

| State | Lives in | Why there |
|---|---|---|
| Regions, settings, undo | `useEditorHistory` in `MediaWorkspace` | Undo/redo and export read the same document |
| Detection runs | `useDetectionRuns` | Asks the worker when settings change; records each reply |
| Detection result | `useAnalysis` | Comes from the worker; becomes regions via `replaceRegions` |
| Media element + playback | `MediaWorkspace` (`usePlayback`) | The stage and the timeline share one clock |
| Selection (a silence, a clip, or a clip after a cut) | `useTimelineSelection` in `TimelineTrack` | Only the timeline cares |
| Trim drafts | `useRegionTrimDraft`, `useCutEditing` | Drawn through the same clamp the commit uses |
| Scrubbing and snapping | `useRulerScrub`, `useSnapping` | Only the timeline cares |
| Zoom and scroll | `useTimelineZoom` inside `TimelineTrack` | Only the timeline cares |
| Current time | `useCurrentTime`, used by the playhead alone | So only the playhead re-renders each frame |

`Timeline` and `TimelineTrack` are split on purpose: the track's scroll and zoom listeners attach in effects, so the
track only mounts once the audio is ready and its scroll element exists.

## 5. The clock and the playhead

**The media element is the master clock.** The browser plays audio and video in sync and advances
`currentTime`; everything on screen follows it. The app never runs its own timer for playback.

```mermaid
sequenceDiagram
  participant Media as video element
  participant Clock as useCurrentTime
  participant Head as TimelinePlayhead
  Media->>Clock: play event → isPlaying = true
  loop every animation frame while playing
    Clock->>Media: read currentTime
    Clock->>Head: setCurrentTime(seconds)
    Head->>Head: left = seconds ÷ duration × 100%
  end
  Media->>Clock: pause, seeked, timeupdate
  Clock->>Head: final position
```

- **Why animation frames and not `timeupdate`:** `timeupdate` fires about four times a second, which would make the
  playhead jump. Reading `currentTime` on each `requestAnimationFrame` (about 60 times a second) moves it smoothly.
- **Why only the playhead re-renders:** `useCurrentTime` is called inside `TimelinePlayhead` (and the timecode
  display), not in the track. The track, canvas and regions don't re-render during playback.
- **On the frame, not between frames:** the line is drawn at the start of the frame on screen (`frameAtSeconds`),
  the same frame B splits at, so zoomed in it sits on a cut instead of partway into the frame. Playing, it steps a
  frame at a time, which only shows when a frame is wider than a pixel.
- **Clipped at the ends:** the playhead sits in an `overflow-hidden` layer the size of the content. At the last frame
  its line and triangle would otherwise poke past the content and give the scroll box a scrollbar.
- **Seeking:** clicking or dragging the ruler converts the pointer to a frame, snaps it (§15), and calls `seekTo`
  with the middle of that frame. The media element seeks; its `seeked` event updates the playhead. One path, no special
  case for scrubbing.
- **Exactness:** audio-only files play ffmpeg's decoded WAV and video uses the file's own frame timestamps, so the
  position the clock reports is the position detection and export use (decision #33).

## 6. Drawing the view

Every paint draws the frames from `firstFrame` to `lastFrame`, which `getTimelineView` computes from the scroll
position and zoom:

$$
\text{firstFrame} = \frac{\text{scrollLeft}}{\text{viewport} \times \text{zoom}} \times \text{totalFrames}
$$

**Waveform.** The peak pyramid (built once in the worker from the 16 kHz analysis audio) holds min/max pairs at 80
samples (5 ms) per pair, then 160, 320… The waveform is drawn as one column per device pixel, edge to edge, so the
columns' minimums and maximums join into one continuous shape. `getWaveformColumns` asks for one pair per column for
just the visible window. It picks the coarsest level that still has at least one pair per column (`selectPeakLevel`),
so zoomed out it reads a handful of coarse pairs, zoomed in the fine ones. Each column's frame is checked against the
regions; columns inside a silence use `--wave-silent`.

**Exact at every zoom.** Each column shows the true lowest and highest point of the audio under it, never a blend.
Zoomed out, that comes from the peak levels. Once a column covers less than 5 ms (the finest level), it comes from the
48 kHz audio the tape plays, fetched for the view only, with the line between samples counted at the column's edges.
Each column is filled to the center line. Until the samples arrive, the finest peaks are drawn stepped.

Columns are placed by time (16,000 samples a second), never stretched to the file's length, so the waveform stays
under its silences when a video's sound is longer or shorter than its picture. The volume meter reads the same peaks
the same way.

Columns sit on a grid fixed to the source audio, not to the view's edge: column *n* covers source frames
*n* / (`pixelsPerFrame` × `devicePixelRatio`) up to the next column (`getColumnSpan`), and a clip draws only the whole
columns inside it. Scrolling or trimming moves the columns but never changes what one shows, so the waveform doesn't
"boil". Each clip's offset is rounded to a device pixel once, so all its columns move together. Columns are gathered
into one path per color and filled twice, and the canvas is
resized only when its size changes. The canvas repaints in the same frame as the scroll (the scroll state is flushed at
once and the canvas paints in a layout effect), so it never lags the overlays.

**Ruler.** `chooseRulerStep` picks a major step from whole frames (1, 2, 5, 10) or whole timecode seconds
(1 s … 1 h, counted in timebase frames) so that labels are at least 96 px apart, and `getRulerTicks` adds a minor step
that divides it. `RulerCanvas` remembers the step: it moves to a sparser one once its labels crowd under 96 px, but
to a denser one only once that one's labels would sit 192 px apart, so a small resize or zoom keeps the labels it
shows. Because steps are whole frames or whole timecode seconds, every labeled tick lands exactly on a frame
and its label; labels go through `formatTimecode` with the file's start timecode and drop-frame flag. A label that
wouldn't fit before the ruler's right edge is left out, never cut off; its tick still shows.

**When it repaints:** when the view, peaks or regions change, and when the theme changes (colors come from CSS
variables). A resize reaches it through the scroller over the canvas, which has the same box: a new width (the window
being resized) renders the track 150 ms after it stops, and until then the browser stretches the last picture and
places the overlays (positioned in percent) with no script at all, so dragging the window stays smooth. A new height
alone (the timeline dragged taller) renders at once. The canvas is scaled by `devicePixelRatio` so bars stay sharp.

## 7. Zoom and scroll

`zoom` is how many viewport widths the whole file spans: 1 fits the file, 4 shows a quarter of it. Zooming keeps the
point under the pointer still (`getZoomedScroll`):

$$
\text{newScrollLeft} = \frac{\text{scrollLeft} + \text{anchorX}}{\text{viewport} \times \text{fromZoom}} \times
\text{viewport} \times \text{toZoom} - \text{anchorX}
$$

The result is clamped to the scrollable range, from 0 to $\text{viewport} \times (\text{toZoom} - 1)$.

The order matters: set the new zoom (the content box grows), then, in a layout effect before the browser paints,
set `scrollLeft`. Doing it the other way round would clamp the scroll to the old, narrower width. A pinch or wheel
sends several steps per frame, so each step builds on the zoom and scroll the previous step asked for, not on the
last one drawn; otherwise the steps overwrite each other and the zoom jumps back.

- **Inputs:** buttons zoom around the center; Ctrl+wheel and trackpad pinch (which browsers report as Ctrl+wheel)
  zoom around the pointer through a non-passive listener, so the page itself doesn't zoom; two-finger touch pinch is
  tracked with pointer events and zooms around the point between the fingers, with the native pan blocked while two
  fingers are down so it can't fight the zoom; one-finger pan and the scrollbar scroll natively.
- **Limits:** zoom stops at 24 px per frame, or sooner on a long file, so the timeline stays under 16 million px,
  below Firefox's limit (`getMaxZoom`); below zoom 1 there's nothing more to see.

## 8. Regions and the document

```ts
type Region = Readonly<{ id: string; start: number; end: number }>;
```

- `start` and `end` are frames; `end` is exclusive. Ids come from the start frame, so a silence keeps its id across
  re-detection as long as its start doesn't move.
- Each detection result becomes the document's regions through `replaceRegions`. The document, not the detection
  result, is what the timeline draws and what exports will read.
- A region is drawn at `start ÷ totalFrames` of the content width and is a real `<button>` labeled like
  "Silence 2, 00:00:01:50 to 00:00:03:00, will be removed", so Tab reaches it and screen readers announce it.

## 9. Editing

Every edit is an action on the pure reducer, and every committed action is one snapshot in the undo history:

```mermaid
flowchart LR
  Handle["Trim handle drag<br/>(pointer → frame)"] -- "on release" --> Reducer
  Delete["Delete marker"] --> Reducer
  DeleteClip["Delete clip<br/>(range becomes a remove region)"] --> Reducer
  Slider["Slider change committed"] --> Detect["detection"] --> Reducer
  Reducer["timelineReducer → edits/<br/>editRegion · removeClip · replaceRegions ·<br/>rippleDelete · editCut"] --> Commit["commit → history<br/>(snapshots, 200 steps)"]
  Commit --> Undo["Undo / Redo<br/>move between snapshots"]
```

- A trim drag shows the edge moving live but commits once, on release, so one drag is one undo step.
- **Nothing ever overlaps or overwrites.** `trimRegion` snaps to whole frames and clamps each edge between its
  neighbors: a start can't go before the previous region's end, an end can't pass the next region's start, and
  neither can leave the file or cross its own other edge. Dragging into a neighbor stops at its edge; it never
  trims, merges or swallows it. Regions may touch, never overlap.
- **Deleting a clip.** The audio between two regions is a clip (for example a pop or burst of noise detection kept).
  Selecting it and pressing Delete marks its whole range for removal. Silences that it touches join
  it, so silence, clip and silence become one region (the leftmost keeps its id), as trimming an edge into a neighbor
  already does. It's one undo step.
- **Splitting a clip (B, the blade).** `splitAtFrame` adds a split at the start of the frame under the playhead, so
  a pop inside speech becomes its own clip to select and delete. Before a cut, splits live in the document's
  `splits` (source frames) and `findClips` cuts clips at them; after a cut, the clip's kept range in `cuts` becomes
  two touching ranges. Either way the pieces draw as touching clips, the same as at a removed silence. B on a split
  joins the pieces again (before a cut, the split goes; after, two ranges that
  touch in the file become one). A split only sits strictly inside a clip: B in a silence, on a region's edge or at
  either end of the file does nothing, and the reducer drops any split an edit has covered or put on a region's edge
  (deleting a piece, trimming a silence over it, re-detecting), so none is ever left invisible. A cut carries splits
  into `cuts` as boundaries. Splits are whole frames, so cuts and exports stay frame-exact; a split that's never
  used to delete anything changes no export but an editor timeline's clip count after a cut.
- Undo restores the regions, the settings and the settings those regions were detected with. Detection runs only
  when the settings differ from the detected ones (`useDetectionRuns`), so undo never re-detects and discards edits.
- Settings changes less than 600 ms apart are one gesture: dragging a slider is one undo step.
- **The toolbar** shows what's selected (its name and range) and the toolbar's Delete removes it: **Delete marker** for
  a silence, which leaves that pause in, or **Delete clip** for a clip. Delete and Backspace work while the timeline has
  focus; Esc clears the selection, and so does a press anywhere outside the timeline's own controls
  (`useClearOnOutsidePress`), a gap between clips included. The ruler, the clip and silence boxes (with their trim
  handles), the toolbar's Delete, the zoom buttons and the stage's scrubber carry `data-keeps-selection`, so scrubbing
  never drops what you selected; a press on the scroll layer itself is its scrollbar and keeps it too. Closing or
  replacing a file with edits asks first.

## 10. Channels (decided: lanes up to two)

Detection listens to a mono mix of every channel, which is right: silence means silence on every channel. The
track shows what the file has:

- **Mono:** one lane and a `Mono` badge.
- **Stereo:** two lanes, L above R, and a `Stereo` badge. Interviews often put one lavalier on each side, so seeing
  each side tells you who is talking; regions and the playhead span both lanes because cuts apply to both.
- **3 or more channels:** one mixed lane and a `6 ch · shown mixed` badge. Lanes that thin are hard to read on a
  laptop, and surround speech files are rare.

Considered: a badge only (hides who's talking), and a lane per channel (unreadable past two).

How it works:
- The upload info carries `audio.channels`; the track shows `describeChannels` as a badge. It also carries how many
  audio tracks the file has and the first one's name, for the track badge (`describeTrack`).
- Stereo files ask the PCM route for `?channels=2`. The worker splits the interleaved samples (`splitStereo`) into
  left, right and their mix: a peak pyramid per side becomes `lanePeaks`; the mix drives detection and the stage's
  waveform. Mono and 3+ channel files stay one mixed decode, so they cost nothing extra.
- `TimelineCanvas` divides the band under the ruler into one lane per entry in `lanePeaks`, labeled L and R for
  stereo; regions, the ruler and the playhead span all lanes unchanged.

## 11. Ripple or leave gaps

**Ripple delete** removes every region marked "remove" and closes the gaps: later material moves earlier. A toggle
next to it, **Leave gaps**, keeps everything at its original time instead, with empty space where the silences were.
Ripple is the default.

- **Timeline view:** after ripple the timeline shows the condensed sequence; with gaps it shows the kept clips at
  their original times.
- **Editor timeline exports** (Premiere Pro, DaVinci Resolve and others): ripple writes clips back to back; with gaps, each clip keeps its original record time, so editors can tighten by hand.
- **Media exports:** ripple cuts the removed parts from video and audio; with gaps, the file keeps the original's
  length, frames and timecode, and the audio inside each removed part is replaced by silence, sample-exact.
- **Exporting before a cut** (`buildExportSequence`): media and NLE exports apply the silences as if
  Ripple delete had run, in the chosen mode, so an export never comes back unchanged because Cut wasn't pressed.
  After a cut, exports use the cut sequence as it is.

After a cut, clip edges can be dragged and clips deleted, with ripple or gaps (§11a).

### 11a. After a cut: the sequence model

A cut turns the document's `cuts` (kept source ranges, in order) into **clips**. Everything after a cut works in
**sequence frames**, the timeline's own clock, and maps to **source frames** in the file only when it reads audio.

| | Ripple (default) | Leave gaps |
|---|---|---|
| Clip *i* starts at (sequence) | sum of the lengths of clips before it | its source start (unchanged) |
| Sequence length | sum of clip lengths | the file's length |
| Between clips | nothing, clips touch | empty space |

- **One mapping, in `lib/timeline`:** `buildSequence(cuts, mode)` lists each clip as `{ sourceStart, sourceEnd,
  sequenceStart }`. `sequenceToSource(frame)` and `sourceToSequence(frame)` convert through it with whole-frame
  arithmetic only, so a cut never drifts. Unit tests pin exact frames at every clip boundary.
- **Playback** keeps the media element as the clock (`usePlaybackJumps`, checked every animation frame, and on the
  media's time updates while the tab is hidden, since hidden tabs get no animation frames). With
  ripple, when the file position leaves a clip it seeks to the next clip's start (the frame-middle seek from §15),
  and pauses after the last, or with **Loop** on starts again at the first clip. The first check after Play decides
  where playback starts (`findPlayStart`): from the end it starts again at the first clip, from removed material at
  the next clip. It's the same check that stops at the end, so one press of Play is always enough.
  With Loop on, a seek stops at the middle of the last frame: a seek to the very end counts as reaching it, and the
  browser's loop would jump to the start, so a drag held past the end flipped between the two.
  With gaps, sequence time *is* file time, so it plays straight through and mutes outside the clips: the clock stays
  exact with no timer. "Skip silences" before a cut uses the same module.
- **Skips in a video are seamless** (DECISIONS #132): a seek stalls playback for 50–200 ms, so a second video element
  (`useTwoPlayers`, `useStandby`) does the skip instead. It waits, muted, 0.4 s before the next clip, starts just early
  enough to reach that clip's first frame as the one on screen ends, and swaps places with it. Its speed is nudged
  while it's muted so the two meet (`steerSpeed`), and it never takes over before the next clip's first frame
  (`judgeHandover`); the player going out may run up to 0.25 s past its end. When the standby player isn't ready, the
  seek above happens instead: clips too short to get ready in (about half a second), shuttle speeds (L), hidden tabs
  and audio-only files.
- **The main timecode** shows sequence time too (`TimecodeDisplay` maps through `sourceToSequence`).
- **Detection after a cut:** moving a slider starts over from freshly detected silences (the cut is dropped), and the
  panel says so; Undo brings the cut back.
- **Drawing:** the canvas draws each visible clip's slice of the waveform at its sequence position. Columns are found
  per clip with the existing `getWaveformColumns`, so the peak pyramid is untouched.
- **Clip edges** change a clip's source range, by whole frames. An edge can grow only into material that no other clip
  uses (the removed silence beside it) and never past the file's ends. With ripple, later clips move with it; with
  gaps, it stops at the neighboring clip, which is the same rule there.
- **Delete clip** removes it from `cuts`. Ripple closes the space; gaps leave it. The last clip can't be deleted (an
  empty sequence has no length); the bar says why.
- **Undo** covers all of it: `cuts` live in the document snapshot. The silence regions are kept underneath, so undoing
  the cut brings back exactly the regions you had.
- **UI:** `Ripple delete` (scissors icon) and a `Leave gaps` icon toggle sit in the timeline toolbar beside the zoom
  buttons, disabled when nothing would be left. Shift+Delete runs it from the keyboard. There's no separate "uncut"
  button: Undo does that. The toggle can change after a cut, and the view re-lays out at once.
- **Stats line** under the Detection result: `Removes 0:12 of 1:40 (12%) · 9 cuts`, from frame counts, live as the
  sliders move, `aria-live="polite"`, and `—` before detection finishes.

## 12. Growing to more tracks

The layers already separate "where in time" (one shared axis: view, ruler, playhead) from "what's drawn per track".
More tracks would mean the document holds a list of tracks, each with its own lanes and regions; the canvas paints
each track's band; the ruler and playhead stay single and span them all, because there is still one clock.

### Drawing only what's near the view

`TrackOverlays` draws a button only for items within one view's width either side of the view
(`getOverlayWindow`), plus the selected one, so a file with thousands of silences keeps a light page. The track has
one tab stop: the selected item, or the first in view. `useTrackTabbing` makes Tab and ⇧Tab walk every item in time
order (`listTrackItems`): the next is selected, scrolled into view and focused, drawn or not. At either end, Tab
leaves the timeline as usual.

## 13. Performance budget

| Situation | What re-renders | What repaints |
|---|---|---|
| Playing | The playhead and timecode only | Nothing |
| Scrolling | The track (new view) | The canvas, once per scroll event |
| Zooming | The track | The canvas |
| Dragging a slider | Workspace and regions | The canvas (new regions) |
| Theme change | The canvas | The canvas |
| Resizing the window | Nothing until it stops, then the track | The ruler every frame; the waveform's canvas stretched by the browser, then repainted once |

The canvas never exceeds the viewport, so a two-hour file costs the same to draw as a ten-second one.

## 14. Reading the code

In this order; each file is short.

1. **`lib/timecode/getPlaybackTimebase.ts`**: the rate and start frame everything else uses.
2. **`lib/timeline/createTimelineDocument.ts`** and **`timelineReducer.ts`**: the regions, and the switch that sends
   each action to its edit in `lib/timeline/edits/`.
3. **`components/player/usePlayback.ts`** and **`useCurrentTime.ts`**: the clock. `useCurrentTime` is the whole of
   §5 in about forty lines: event listeners for paused changes, an animation-frame loop while playing.
4. **`lib/timeline/getTimelineView.ts`**, **`getZoomedScroll.ts`**, **`getMaxZoom.ts`**: the arithmetic of §6 and §7,
   pure and unit-tested.
5. **`components/timeline/useTimelineZoom.ts`**: zoom state and its inputs. Read `useZoomLevel` for the
   "zoom, then scroll in a layout effect" order.
6. **`lib/waveform/getWaveformColumns.ts`** and **`lib/timeline/getRulerTicks.ts`**: what the canvas asks for.
7. **`components/timeline/TimelineCanvas.tsx`**: the effect that resizes and repaints; then `painting/`:
   `createPainter`, `paintRuler`, `paintWaveform` and `paintSlice` (one clip's waveform).
8. **`components/timeline/TimelineTrack.tsx`**: wires the hooks above to the layer stack of §3; then read its parts
   (`TimelineToolbar`, `TrackOverlays`, `TrackSelectionBar`) and hooks (`useTimelineSelection`, `useRulerScrub`).
9. **`components/timeline/RegionOverlay.tsx`**, **`TrimHandle.tsx`** and **`TimelinePlayhead.tsx`**: one region with
   its handles (dragging previews through `trimRegion`, committing on release), and the only per-frame render.
10. **`lib/timeline/findClips.ts`**, **`ClipOverlay.tsx`** and **`SelectionBar.tsx`**: clips and the actions bar.
11. **`components/editor/useEditorHistory.ts`** and **`useDetectionRuns.ts`**: undo snapshots, gesture steps, and
    when detection runs.
12. **`lib/analysis/splitStereo.ts`**: the stereo split behind the two lanes.

**Tests:** `tests/unit/timeline/*` pin the arithmetic (ticks, view, zoom anchor, max zoom, clamped trims, clips, the
reducer); e2e specs check regions, selection, scrubbing and zoom (`timeline.spec.ts`), editing and undo
(`timelineEditing.spec.ts`) and channel badges (`channels.spec.ts`) in a real browser.

## 15. Following, hover playhead, snapping and scrub

The settings these features use live in one place, `usePlaybackSettings`, saved to localStorage under
`playbackSettings`. The stored text is read through `useSyncExternalStore`, so the settings menu and the timeline
share it without a context. `parsePlaybackSettings` turns whatever is stored into valid settings, field by field,
so anything unknown or broken falls back to the defaults. A setting appears in the menu in the same commit as the feature it controls,
never as a control that does nothing yet.

| Setting | Where | Default |
|---|---|---|
| Follow while playing: Scroll at ¾ / Fixed playhead / Off | Settings menu, Playback | Scroll at ¾ |
| Hover playhead | Settings menu, Playback | Off |
| Scrub audio | Settings menu, Playback | On |
| Snapping | Magnet toggle beside the zoom buttons | On |
| Skip silences | Toggle beside the transport | Off |

**Following.** All in content pixels: `x` is the playhead (`fraction × contentWidth`), `s` the scroll position, `W`
the visible width. One pure function, `getFollowScroll`, returns the new `s` or `null` for no change, clamped to
`0 … contentWidth − W`:

- Scroll at ¾: when `x − s > 0.75 W`, `s = x − 0.75 W`. When the playhead is out of view behind (after a seek),
  `s = x − 0.25 W`. Playing backward (J) mirrors it: when `x − s < 0.25 W`, `s = x − 0.25 W`, and a playhead out of
  view ahead is brought to ¾. Following also runs while the tape plays, not only the media element.
- Changing the mode applies at once, even paused or after scrolling by hand (switching to Fixed centers the playhead
  then, not on the next play).
- Fixed playhead: `s = x − 0.5 W`. At the very start and end the clamp wins, so the playhead moves there, as in NLEs.
  `x` is rounded to a whole pixel and the playhead line is placed at that same `x`, so a fixed playhead stays on one
  pixel instead of wobbling by rounding.
- Off: always `null`.

While a pointer is held on the timeline (dragging the playhead or a trim handle), following waits and picks up again
on release. Scrolling under a held pointer moves it to a new time, which would scroll again and run the playhead off.

It runs only while playing and zoomed in, inside the playhead's animation frame, and writes `scrollLeft` directly
(no React state). The canvas then redraws the visible window each frame, which §13's budget already allows. Wheel,
touch or a scrollbar drag during playback (real input events, not our own `scroll` events) pauses following until
the next play.

**Hover playhead.** A `HoverPlayhead` component owns the pointer position, so only it re-renders as the mouse moves.
It is a 1 px line with the timecode of the frame under the pointer, shown for `pointerType === "mouse"` only. It is
hidden while dragging, scrubbing or trimming, and when the pointer leaves. It is visual only and never plays audio.

**Snapping.** `snapFrame(frame, targets, tolerance)` returns the nearest target within the tolerance, else the frame.
The tolerance is 8 px in frames: `8 / (contentWidth / totalFrames)`, so it stays 8 px at every zoom. The playhead
snaps to region edges; a trim handle snaps to the playhead (neighboring edges are already hard stops). Holding ⇧
during a drag ignores snapping.

**Seeking lands on whole frames.** A ruler click or drag seeks to the middle of the frame under the pointer (after
snapping), through `frameMiddleSeconds`, the same helper frame stepping uses. Seeking to a frame's very start can come
back a hair early (2.05 s stored as 2.0499…) and show the frame before.

**Scrub audio.** Dragging the ruler or the stage waveform (`useScrubDrag`) also plays the audio on a second tape that
chases the pointer at normal pitch, backward too, landing on the playhead whenever the hand stops
(`REVERSE_PLAYBACK.md` §5). A frame step plays its frame on the same tape (`useStepSound`, DECISIONS #133). With the
setting off, drags and steps are silent.

**Tests.** Unit tests pin `getFollowScroll` (each mode, both clamps, the out-of-view case), `snapFrame` (inside, at
and past the tolerance; nearest of two) and `parsePlaybackSettings` (junk falls back). E2E: zoomed-in playback keeps
the playhead in view; the hover line appears only with the setting on; a drag near an edge lands on it, and with ⇧
it doesn't.
