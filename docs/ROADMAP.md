# Remove Silence — Roadmap

Four one-week sprints, five working days each. Each day ends with `pnpm verify` green and the day's commits reviewed.
Commits are small and focused (one concern, ≤ ~10 files, ≤ ~300 hand-written lines), and from Day 2 on **every commit
passes `pnpm verify` on its own**. A commit ships its tests with it.

**What a commit is:** one completed feature, one real bug fix, or one optimization of a section of code. Not a whole
milestone, and not half a feature. The day/week schedule is a planning lens only: commits keep real timestamps, and
`fix:` / `perf:` / `refactor:` commits are added as they come up.
Related work goes together (a feature, the control that applies it and its tests). Unrelated work never does: a typo
fix or a small color tweak found along the way is its own commit, however small.

**Flow:** each day's work goes on a branch named `sprint<N>/<day>-<topic>` (for example `sprint1/tue-timecode`). The
user reviews each commit's diff, and the branch is merged into `main` with `--no-ff` only after approval, so `main`
reads like merged PRs and never contains unreviewed code.

Legend: each bullet is one planned commit (Conventional Commits). Scope in parentheses.

---

## Sprint 1 — Foundations and pure core

**Goal:** a repo anyone on the team could pick up, and all core logic done as pure, tested functions with no UI yet.

### Mon — Project setup
- `docs: add implementation plan and design spec`
- `chore: scaffold Next.js app with strict TypeScript`
- `chore: add ESLint rules for project code style`
- `test: add Vitest and Playwright with smoke tests`
- `docs: add README, roadmap and project working rules`

### Tue — Timecode and safe formatting
- `feat(timecode): convert frames to and from non-drop-frame SMPTE`
- `feat(timecode): support drop-frame timecode for 29.97 and 59.94`
- `feat(format): add safe formatters for timecode, duration and decibels`

### Wed — Silence detection
- `feat(detect): compute RMS levels in dBFS over fixed windows`
- `feat(detect): build silent runs from threshold and minimum length`
- `feat(detect): apply pre head and post tail, snap regions to frames`

### Thu — Timeline model
- `feat(timeline): add region model and select/keep/delete actions`
- `feat(timeline): trim region edges with clamping and merging`
- `feat(timeline): ripple delete marked regions into a cut list`

### Fri — Undo and shortcuts core
- `feat(history): add immutable undo/redo history`
- `feat(shortcuts): normalize, parse and label key combos`
- `feat(shortcuts): add default keymap, overrides and conflict detection`

**Sprint review:** demo the core through unit tests (detection on synthetic signals, ripple delete, undo).

---

## Sprint 2 — Local server and media pipeline

**Goal:** drop a file in, get metadata, playback and PCM back, safely.

### Mon — ffmpeg integration
- `feat(server): check ffmpeg and ffprobe availability at startup`
- `feat(server): probe media metadata (streams, fps, start timecode, VFR)`

### Tue — Upload and security
- `feat(security): guard API routes to localhost host and origin`
- `feat(api): stream uploads to temp storage with a size limit`
- `feat(errors): map server errors to short user-facing messages`

### Wed — Streaming
- `feat(api): stream source media with HTTP range support`
- `feat(api): serve 16 kHz mono PCM for analysis`
- `feat(server): clean up temp media on delete and at startup`

### Thu — Fixtures and end-to-end coverage
- `test: add script to generate tone/silence fixture media`
- `test(e2e): cover upload, probe and playback endpoints`

### Fri — Analysis in the browser
- `feat(waveform): downsample PCM into a peak cache`
- `feat(worker): run silence detection in a Web Worker`

**Sprint review:** `/security-review` of the server routes.

---

## Sprint 3 — Editor UI

**Goal:** design A on desktop, tablet and phone, with themes, a working timeline and every default state.

### Mon — Dev environment and design system
- `chore(dev): add preview config and spoken sample media for trying the app`
  - `pnpm samples` generates sample files into `samples/` (git-ignored) with ffmpeg: a clean interview
    (synthetic speech via flite, with pauses), the same with background noise, an audio-only WAV and a
    29.97 drop-frame MOV. Falls back to tone bursts when ffmpeg lacks flite.
  - `.claude/launch.json` so the app opens in the preview pane, and a "Try it" section in the README.
  - From here on, every UI commit can be tried in the browser before it's approved.
- `feat(security): send security headers with every page`
  - `frame-ancestors 'none'` (blocks clickjacking), a CSP following Next 16's guide, `X-Content-Type-Options`,
    `Referrer-Policy`. From the Sprint 2 security review; lands with the first page.
- `chore(ui): initialize shadcn and enable React Compiler`
- `feat(theme): add theme token data with a contrast test`
- `feat(theme): add settings menu with appearance and theme`

### Tue — App shell
- `feat(ui): add responsive app shell for design A`
- `feat(ui): add empty state drop zone and section error boundaries`
- `feat(ui): add video stage, transport and timecode display`

### Wed — Detection controls
- `feat(ui): add detection sliders with numeric inputs`
- `feat(ui): add mobile bottom sheet and tablet side sheet`

### Thu — Timeline rendering
- `feat(timeline): draw waveform and ruler on canvas`
- `feat(timeline): render regions, selection and playhead scrubbing`
- `feat(timeline): add zoom and scroll with pinch support`

### Fri — Timeline editing
- `feat(timeline): add trim handles for mouse and touch`
- `feat(timeline): wire keep, delete and undo/redo to the UI`
  - Includes deleting a clip: selecting the audio between regions and pressing Delete marks its range for removal.
- `feat(timeline): show mono or stereo, with two lanes for stereo`
  - Upload info passes the channel count; stereo PCM gives a peak pyramid per channel (detection still uses their
    mix); the canvas draws one or two lanes with a `Mono` / `Stereo` badge, and 3+ channels one mixed lane.

**Sprint review:** React DevTools Profiler pass (no needless re-renders); review on a real phone over `--lan`.

---

## Sprint 4 — Editing workflow and exports

**Goal:** the full daily-use loop: detect, adjust, cut, export to an NLE.

### Mon — Editing workflow
- `fix(player): give the audio-only stage the timeline's playhead marker` (no round knob)
- `fix(timeline): clear the selection on an empty click, keep it while scrubbing`
- `fix(timeline): keep the playhead inside the track at the last frame`
- `fix(layout): keep the timeline visible while detection settings are open` (one header toggle at every
  size: collapsible column on large screens, a drawer over the viewer below them)
- `docs: spec following, hover playhead, snapping and scrub settings` (TIMELINE.md, approved before the build)
- `feat(timeline): follow the playhead while playing` (Scroll at ¾ default, Fixed playhead, Off; Playback settings)
- `feat(timeline): add the hover playhead setting and snapping toggle`
- `feat(edit): add ripple delete action and stats line`
  - With a **Leave gaps** toggle (ripple by default), and clip edges that extend or trim without ever overlapping
    (ripple trim when rippling; clamped to neighbors with gaps). TIMELINE.md §11.
  - Proposed: mark part of a clip for removal by dragging across the waveform or setting in/out points.
- `feat(playback): add skip-silence preview and silence navigation`
  - A visible **Skip silences** toggle beside the transport, off by default and remembered.
  - Navigation is the silence stepper pill beside the transport (DESIGN_SPEC.md §8), plus ↑/↓.
- `feat(shortcuts): add global keyboard handler`
- `docs: write the reverse playback spec`
  - `docs/REVERSE_PLAYBACK.md`, written before any code and approved by the user before the build starts. It stands
    on its own so it can be shared outside this project: why `playbackRate` can't reverse, the Web Audio graph, the
    worklet's sample-reading loop with interpolation, chunked streaming around the playhead, turning drag speed into
    playback rate, the click-free handover, reverse video by frame stepping and the WebCodecs upgrade, and how to
    test it. Code samples in plain TypeScript and Web Audio, then a short section on how it maps onto this repo.
- `feat(playback): add real reverse playback and tape-style scrub audio`
  - An `AudioWorklet` plays decoded audio at any speed and direction (J/K/L shuttle, drag-scrubbing behind the
    **Scrub audio** setting, on by default), with a chunked 48 kHz stream and WebCodecs reverse video (frame stepping as the fallback).
    See PLAN.md §4.

### Tue — Shortcut editor and presets
- `feat(shortcuts): add shortcut editor dialog`
- `feat(presets): save and recall detection presets`

### Wed — Playback copies for files the browser can't play
Moved up from the Phase 2 backlog: a ProRes upload showed a black viewer with no message, which looks broken. Design
in PLAN.md §5, copy in DESIGN_SPEC.md §10. No prompt: the copy is made automatically.
- `feat(media): check whether this browser can play the upload`
  - `MediaCapabilities.decodingInfo` from the probe's codec, profile and bit depth, `canPlayType` as a fallback; a
    file that loads but never shows a picture (video width stays 0) also counts as unplayable.
- `feat(api): make a frame-exact H.264 playback copy with progress and cancel`
  - Same frame rate, frame count and start timecode as the original (a test pins the counts); up to 1080p; one job
    at a time; counted in disk use and the stale-file sweep. Detection and exports keep using the original.
- `feat(ui): show the playback copy's progress in the stage`
- `feat(upload): explain BRAW and R3D, which ffmpeg can't read`

### Thu — Media export
- `feat(timeline): give every waveform lane at least 64 px` (first). On the iPhone the lanes were a squiggly line;
  instead of a drag handle, each lane (two for stereo) gets a fixed minimum height and the viewer takes what's left,
  so nothing shifts when selecting.
- `feat(export): build ffmpeg arguments for media formats`
- `feat(api): run export jobs with progress and cancel`
- `feat(ui): add export menu and progress` (lean: video and audio groups, progress and Cancel in the button's place,
  Try again on failure), and "Export to editor" with all five editors from Friday. Ctrl+E and
  remembering the last format come with the split button on the polish day (done Monday).

### Fri — NLE export
- `feat(export): write CMX3600 EDL`
- `feat(export): write Premiere FCP7 XML`
- `feat(export): write DaVinci Resolve FCPXML`
- `feat(export): write Final Cut Pro FCPXML`
- `feat(export): write OpenTimelineIO (.otio)`
  - The open, JSON-based interchange format from the Academy Software Foundation. Resolve and recent Premiere Pro
    import it; Avid's support is a preview and Final Cut Pro has none natively, so it complements the other formats
    rather than replacing them. Written from scratch (it's plain JSON), verified by importing into Resolve.
  - Current Final Cut Pro reads FCPXML, not the classic FCP7 XML Premiere uses, and expects a newer FCPXML version
    than Resolve's. Shares the Resolve writer where the versions overlap; the exact version is confirmed by importing
    into the app (nle-formats skill).

### Mon (overflow) — polish
- `fix(audio): play scrub and reverse audio on iPhone` (done; from the iPhone test: scrub audio is silent). If silent
  mode is the cause, set `navigator.audioSession.type = "playback"`; otherwise unlock audio on the first touch.
  The real cause is that AudioWorklet needs a secure page, so LAN mode now serves HTTPS (`--experimental-https`,
  mkcert root certificate trusted on the phone), and the fix from `stash@{0}` is ported onto it. Confirmed on
  the iPhone: scrub and reverse audio play.
- Discuss first, then build: **transport and playback rethink** (done), one design for the media buttons and playback,
  agreed before any of it is coded, then built in small commits.
  - Drop the ‹ › frame-step buttons: on a phone they read as "next silence". ←/→ keep stepping frames. Then see
    whether the silence stepper (on a second line on phones today) fits beside play.
  - A playback speed button: `1×`, opening 0.5× to 2× in quarter steps; forward playback keeps its pitch, and J/L
    presses start from the chosen speed.
  - Slow shuttle with Shift+J and Shift+L at 0.5×, below the J/L ladder. To decide: whether holding K while tapping
    J or L also plays slowly, and whether repeated Shift presses step down to 0.25×.
  - Mute and volume: a speaker icon toggle on the track header (the only mute) and a volume slider by the
    transport, for playback only (exports never change), applied to the video element and the tape (scrub and
    reverse). iPhone Safari ignores a media element's volume, so there the slider is hidden and mute still works.
  - Agreed from the mockup (DESIGN_SPEC §8 Transport): no K-hold or 0.25× slow shuttle for now; mute stays green.
- `test(e2e): cover edge cases and mobile flows`
- `fix: accessibility and polish from review`
  - An axe audit of the main screens, light and dark, desktop and phone, plus a keyboard walk of the whole page:
    every control is reachable and shows a focus ring. Fixed: the sliders used the browser's own outline instead of
    `--ring`, and four shortcut cells were named `Ctrl+O` while showing the caps `Ctrl` `O`.
- `fix(shortcuts): a bound key always wins over the focused control`
  - Like Resolve, Space plays and pauses even when a button has focus. Any key bound to an action, Enter and Tab
    included (Tab is no longer reserved), runs it instead of pressing a button or moving focus. Unbound keys keep
    their browser behavior; text fields, sliders and open menus or dialogs keep their own keys.
- `feat(settings): fold the theme list into one Theme select` (done as `feat(settings): fold the theme list into one
  Theme row`: `Theme  Default ● ● ● ›`, opening the themes beside the menu)
  - The Settings menu's Theme section takes too much room: one row, `Theme  [Default ▾]`, opening the themes as a
    submenu or select, like the other one-line settings.
- `feat(ui): number the upload and playback copy as steps` (done: the browser checks the picked file first, one bar
  runs across both steps, and the workspace waits for the copy)
  - `1/2 Uploading interview.mov…`, then `2/2 Making a playback copy…`, when a copy follows; a file the browser plays
    shows plain `Uploading…`. The copy already shares the upload notice's look. To decide then: whether a copy is
    needed is only known once the server has probed the file, after the upload, so step 1 needs an early guess (the
    file's type) or a quick server probe before the upload finishes.
  - The workspace appears all at once when the last step ends: no waveform, timeline or detection beside a black
    viewer while the copy is made, as happens today. This replaces DESIGN_SPEC §10's "the timeline, waveform and
    detection are usable while it runs", which is revised in the same commit.
- `feat(settings): open Settings as a bottom sheet on phones` (done)
  - From the iPhone test: the dropdown's Theme list opened beside the menu and off the screen. The phone gets the
    sheet DESIGN_SPEC §4 already describes; Theme opens its list in place.
- `feat(ui): drag a bottom sheet down to close it` (done)
- `feat(export): open Export as a bottom sheet on phones` (done)
  - Export to editor opens its list in place, like Theme in the Settings sheet.
- `fix(ui): audit spacing, typography and hierarchy at every breakpoint` (branch `sprint4/mon-spacing-audit`;
  requested before moving on, approved by the user from screenshots at desktop, tablet and phone widths)
  - The Settings menu's Appearance segments touched the Theme row's hover background.
  - Menu section headings (Appearance, Follow while playing, Export video…) read like items: one heading style
    for every menu and the shortcuts list, clearly set apart from the rows.
  - Menu rows share one height, inset and corner radius, and every row is 44 px on touch screens.
  - Toolbars mixed 4 px and 12 px between controls: 8 px everywhere, matching the Detection panel.
  - Panels keep the spec's 12 px padding on phones (was 16 px). The Leave gaps checkbox becomes an icon toggle,
    so the timeline toolbar fits on one row on a phone; on narrower screens its buttons wrap instead of being cut off.
  - A panel that scrolls (Detection in a short window) scrolls inside its padding, so text is never seen cut off
    by the panel's border; it disappears at an invisible edge 16 px in.
- `fix(export): remove the silences even when Cut wasn't pressed`
  - Reported by the user: someone who sees silences skipped and exports without pressing Cut gets the file back
    unchanged and thinks the app is broken. Exports now apply the regions marked remove (muted with Leave gaps).
- `fix(ui): square, 1 px region edges; theme swatches after the name` (done)
  - The red silence regions draw a 2 px border on both edges all the time, which reads heavy across a long file.
    Unselected regions get a hairline (1 px) edge; the selected region keeps the 2 px border (and its trim handles),
    so the selection stands out.
- `fix(export): disable Export when nothing would be left`
  - Found by the edge-case tests: with every part marked as silence, Export still ran and downloaded the whole file
    unchanged as `name-cut.wav`. The Export button is now disabled until something would be left.

Sprint 4 runs one day over, into the Monday after; Sprint 5 starts the day after.

**Sprint review:** import each NLE export into Premiere, Resolve and Avid (manual), then `/security-review` and `/code-review`.

---

## Sprint 5 — GitHub, issues and pull requests

**Goal:** once the app works end to end, run the project like a real team: code on GitHub, work tracked as issues,
every change merged through a reviewed pull request.

### Mon — Repository and CI
- Create the GitHub repository and push `main` with its full history. Name and visibility (public or private) are
  confirmed with the user before anything is published.
- `ci: run pnpm verify on GitHub Actions`
  - Runs on every push to `main` and every pull request, on an Ubuntu runner.
  - Steps: checkout, pnpm (version from `packageManager`), Node 24 with the pnpm cache, `apt-get install ffmpeg`
    (flite included), `pnpm install --frozen-lockfile`, `playwright install --with-deps chromium`, `pnpm verify`,
    then fail on any build warning (as the pre-push hook does).
  - Uploads the Playwright report when the e2e run fails.
- Protect `main`: changes only through pull requests, CI must pass, no force-pushes.

### Tue — Issue tracker
- Labels: `bug`, `feature`, `chore`, `docs`, `security`, `performance`.
- Issue and pull request templates (what changed, how it was tested, screenshots for UI).
- File the open work as issues: the Phase 2 backlog, open security review items, and anything left from Sprint 4.

### Wed — Pull request workflow
- Day branches become pull requests: each links its issue (`Closes #N`), carries the usual small commits, and is
  reviewed and merged on GitHub instead of locally.
- `chore(claude): open pull requests from /day` — `/day` pushes the branch and opens or updates its pull request with
  `gh` instead of merging into `main` locally.
- Update `CLAUDE.md`, the decision log and `TOOLING.md` for the new flow.

---

## Sprint 6 — Code map review, final audit and release

**Goal:** anyone can find and explain any part of the code, it carries no bloat, and it ships as v1.0.0.

### Mon — Code map review
- `docs: review the code map against the finished code`
  - Read `docs/CODE_MAP.md` top to bottom: every line still true, the main flows still match the code, and each
    area's lines read as one story. `tests/unit/codeMap.test.ts` already guarantees every file is listed.
  - Math-heavy areas (drop-frame, RMS/dBFS, snapping, ffmpeg arguments) get a worked example in `SYSTEM_DESIGN.md`
    if their one line isn't enough, e.g. frame 1800 at 29.97 DF → `00:01:00;02`.

### Tue — Final audit
- `chore: audit report` (posted for review, not committed)
  - Unused code: knip plus the compiler's unused checks (already enforced) and a manual pass for code that is
    used but no longer needed.
  - Duplication: shared helpers that drifted into near-copies (e.g. `isWholeNonNegative` lives in two modules).
  - Performance: profile detection on a 2-hour file, check for needless re-renders, check client bundle size.
  - Dependencies: anything replaceable by a few lines of our own code, or by the platform.
- One focused `refactor:` / `perf:` commit per finding, each reviewed separately.

### Wed — Release
- `chore: release v1.0.0`

### After release — Postmortem
- A discussion, not code. What worked and what didn't, then recommendations for the next project: which skills,
  agents, workflows and processes to use, and how to plan better from the brainstorming stage.
- Feature to discuss (not planned): a blade (cut / add edit) tool, as a toolbar button and the shortcut B, that
  splits a clip at the playhead, so a user can cut out a part of a clip by hand and delete it, instead of only
  trimming edges by dragging. Deleting a piece ripples (closes the gap) unless Leave gaps is on. Proposed design: a
  split is a zero-length region marked `kind: "split"` (silences are `kind: "silence"`; a missing kind reads as a
  silence). Clips are already the spaces between regions, so a split divides a clip in two and Delete clip works as
  it does now; undo needs nothing new. Splits are drawn as a thin cut line, left out of silence counts and the
  stepper, and kept when detection reruns. To check when building: whether Delete clip works before a ripple delete.
- Discussed, not building: video thumbnails, a thin picture track above the waveform, as NLEs show. Off by
  default (a `Thumbnails` toggle by the track badge); hidden for audio-only files. How it would work: after upload,
  a background job on the job queue has ffmpeg write one small frame (about 96 px tall) every second into a sprite
  sheet kept in the upload's folder; the timeline draws, for each thumbnail-wide tile in view, the nearest stored
  frame, so it costs nothing extra while zooming or scrolling, and a dense zoom repeats frames rather than decoding
  more. Is it needed? For talking-head interviews, the app's main use, the picture barely changes, so the waveform
  does the work; thumbnails help mainly with multi-camera or b-roll footage. Cost: an extra encode per upload, disk
  space and timeline height (tight on a phone). Decided: not needed for this app, which already covers its job.
- Feature to discuss (not planned): keyboard shortcut presets, chosen in the shortcut editor: Default, Pro Tools,
  Logic, Audacity, Premiere, Resolve, Avid Media Composer and CapCut layouts, plus creating and saving user presets
  (a named set of the editor's changes). Where an app has no equivalent action, or its key is one the browser keeps
  or would conflict, the preset leaves that shortcut as it is. Open questions: Mac versus Windows variants, and
  keeping each layout accurate as the apps change.
- Feature to discuss (not planned): a transcript view with timestamps and markers at every pause, plus SRT export.
  It's close to a separate app, so the discussion covers whether it belongs here, how it would reuse detection
  (pauses already are the silences), and what it needs (speech-to-text such as Whisper, running locally).
- How commits and PRs work in the real world, compared with ours. Ours: a branch per day, small commits approved in
  chat, git hooks in place of CI, a `--no-ff` merge to `main`, and GitHub used only as a backup, with no PRs. Typical
  startups: a branch and PR per feature or fix, CI and preview deploys on the PR, line-by-line review, branch
  protection, squash or rebase merges, and feature flags for unfinished work. Questions: should each roadmap item be
  its own PR, should the hooks move to GitHub Actions, squash or merge commits, and what PRs give a solo developer
  (a record of each change, CI history, practice for working in a team).
- Next time, planning runs like an early-stage startup of two to five people: features, user flows, architecture
  diagrams and flow charts are drawn and agreed before any code is written.
- Anti-pattern audit, after the end-of-project audit of the app: look for anti-patterns in the code and in the
  user's own guidelines (CLAUDE.md, PLAN.md §3, the lint rules) that are worth improving or rewriting. The house
  style is deliberately different from most codebases, so the bar is real harm (bugs it invites, code it makes
  harder to read or change), not difference from convention. Each finding is discussed before anything changes.

---

## Phase 2 backlog

**Pro Tools export.** Pro Tools takes timelines only as AAF (or OMF), not EDL, XML or OTIO. First, WAV exports
carry a Broadcast Wave time reference set to the timeline's start, so *Spot to original time stamp* places the cut
audio at the right timecode (a few ffmpeg arguments). Then a linked-media AAF timeline (one source clip per kept
range, pointing at the original), written from scratch in TypeScript: a minimal compound-file writer and the few AAF
objects a sequence needs, so no Python runtime; about a day or two, verified by importing into Pro Tools. Replaces the
earlier "Avid AAF (pyaaf2)" idea; Avid reads the same AAF.

**Accent color.** A choice of accent color for the theme (the primary used by buttons, the playhead and pressed
toggles), alongside the existing themes and light/dark appearance.

**Audio fades at cuts.** Short fades (a few milliseconds, or a crossfade) where kept pieces meet, so a cut never
clicks, like the automatic edit fades and Cross Fade transitions in DaVinci Resolve. Applies to media exports
(`afade` per kept piece, or `acrossfade` at each join) and preview playback; the length is a setting. NLE exports
could carry the same fades as audio transitions. Lengths stay exact: fades shape samples, never add or drop them.

**Real waveforms (discuss first).** The timeline draws the audio as separated bars, which hides where a word
starts or ends. Draw it like an editor or DAW instead: a continuous filled shape from each pixel column's minimum
and maximum sample, mirrored around the center line, turning into the sample line itself when zoomed in far enough,
so a cut can be placed by eye on the exact attack or tail. To decide: the same look for the viewer's waveform on
audio files, how silences tint the shape, and the cost of drawing at deep zoom (peaks per zoom level, built from the
decoded samples detection already uses, so timing stays exact).

**Volume meter (discuss first).** A toggle that shows a live level meter with a fader, like the meters in
DaVinci Resolve's Mixer but only the meter: on the right side of the timeline and/or beside the viewer. The meter
moves with playback (and J reverse and scrubbing) and clearly shows green, yellow and red regions, so the person
can see how loud the file is and where it peaks. The fader is the volume slider in another form: playback only,
exports never change. To decide: where it sits on each screen size (and whether phones get it), the dB scale and
where yellow and red start, whether it shows each channel (L and R for stereo), and the colors in every theme
(the contrast test, and lightness so yellow and red differ without relying on hue).

**AI speech detection (Silero VAD).** An opt-in "AI speech detection" checkbox that marks non-speech as silence
alongside the dB threshold, for noisy rooms where loudness alone misses pauses. The model (about 2 MB, ONNX) ships in
`/public` with a checksum and runs locally through `onnxruntime-web`, loaded only when the box is ticked
(DECISIONS #3). Moved out of Sprint 4: a new runtime, its own settings and frame-exact tests are about a day, and
today's detection already does the core job. To decide: its own worker or the detection worker, and the default
way VAD and the threshold combine (PLAN says either can mark silence).

**Syncing several sources (likely out of scope; discuss first).** Lining up separate recordings of one take (a
camera with scratch audio, a recorder, a lav per speaker) by their audio or timecode, then removing silence across
all of them. For: two- and three-person podcasts and interviews where each voice has its own mic, so a cut should
only fall where everyone is quiet, and recorder-plus-camera shoots. Against: every editor already syncs (Resolve,
Premiere, Final Cut); recorders drift apart, so matching by sound means stretching audio, which breaks the
exact-timing rule; and it turns a one-file, one-track app into a multi-file editor. Middle ground: open already
synced material (a multitrack WAV, or files that share timecode or a Broadcast Wave start) and detect silence across
the tracks, with no sound matching. To decide: whether to do the middle ground at all, and how the tracks combine
(silent only when every track is silent).

**Optional BRAW and R3D support** (nice to have; planned in full, moved out of Sprint 4):
Uses tools the user installs, never bundled: a BRAW decoder CLI built against Blackmagic's free SDK (such as
`braw-decode`, set with `BRAW_DECODER`) and RED's `REDline` (`REDLINE`). Picking a `.braw`/`.r3d` checks the tool
before uploading, lazily, cached in memory per format, with a Re-check; other files never run the check. Missing tool:
a not-supported view with Re-check and Choose another file. Audio decodes through the tool at upload; video frames
pipe from the tool into ffmpeg only for playback copies and media exports (no mezzanine). Tool paths must be
absolute executables; arguments hold only server-made paths, never the user's file name.
- `docs: plan optional BRAW and R3D support` (PLAN §5 step 4, DESIGN_SPEC §10 states, DECISIONS)
- `feat(server): find BRAW and RED tools lazily, cached, with re-check`
- `feat(upload): check BRAW and R3D support before uploading`
- `feat(media): read BRAW and R3D through their tools at upload` (exact frame counts pinned by tests)
- `feat(media): decode BRAW and R3D frames for playback copies and media exports`
- `docs(readme): set up the optional BRAW and RED tools`

**Buttery-smooth video scrubbing (discuss first).** Dragging the playhead over video pauses and jumps instead of
gliding the way pro editors scrub. Each move seeks the `<video>` element (`useSteppedVideo`), and the browser decodes
from the last keyframe every time, so long-GOP files stall. Options: a scrub-friendly playback copy (a keyframe every
few frames, or all-intra at a small size), or decoding frames with WebCodecs into a cache around the playhead (the
same work as reverse video below). Playback only: the frame shown must stay the exact frame under the playhead, and
exports never change. To decide: copy or WebCodecs, the extra disk use and copy time, and which files need it.

batch processing · Whisper filler-word detection · WebKit/iPhone e2e (needs system libraries) ·
cap simultaneous ffmpeg processes (Sprint 2 security review, low) · reverse video (WebCodecs) from the playback copy;
files with a copy reverse by stepping today.

**Timeline canvas speed-ups** (only if long files stutter; measure first, see DECISIONS #41): reuse bars between
frames (the source grid keeps them valid at a zoom) · pre-drawn strips per zoom level, copied on scroll · skip
repaints when the view's frames haven't changed. Not planned: painting in a worker (brings back the scroll lag) or
WebGL.
