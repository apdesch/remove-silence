# Remove Silence — Plan

The source of truth for what the app does, with [DESIGN_SPEC.md](DESIGN_SPEC.md) for how it looks. Change this
first (with approval), then the code. How it's built lives in [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md); why, in
[DECISIONS.md](DECISIONS.md).

## 1. Goal

A local, single-user browser app, like DaVinci Resolve's *Remove Silence* as a standalone tool. Open an audio or
video file with speech; it marks every silence on a one-track timeline; adjust, then export media or an editor
timeline.

**Scope: silence only.** The app removes the parts where nobody is speaking, by cutting them out, and never
changes how the kept audio sounds: no noise reduction, voice isolation, music removal or transcription
(DECISIONS #104, #115). Anything that reaches the app another way (a future CLI or chatbot tools) says the same.

## 2. Decisions

| Topic | Decision |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript `strict` |
| Runtime | Local server on **127.0.0.1 only**; no auth, no database |
| Media engine | **Native ffmpeg/ffprobe** on `PATH`, spawned by route handlers |
| Detection | RMS/dBFS on 16 kHz mono PCM in a **Web Worker**, live as sliders move |
| AI detection (Phase 2, #7) | **Silero VAD** (ONNX, ~2 MB) via `onnxruntime-web`, local, loaded only when ticked |
| Editor exports | Premiere FCP7 XML · Final Cut FCPXML · OpenTimelineIO for Resolve and other editors · AAF in Phase 2 (#2) |
| UI | Tailwind v4, Radix primitives, lucide icons; green on gray by default (no purple) |
| Themes | Appearance (System/Light/Dark) plus 10 themes (DESIGN_SPEC §3) |
| Responsive | **Mobile-first**, every feature from 320 px up, touch editing on the timeline (DESIGN_SPEC §7) |
| State | React state changed by pure reducers, immutable, snapshot undo; no state library |
| Tests | Vitest (unit), Playwright (e2e) on generated fixture media |
| Package manager | pnpm |

## 3. Code rules

The product rules live in [CLAUDE.md](../CLAUDE.md), and the code rules in `.claude/rules/`, enforced by ESLint where
possible. Tests check the docs too: what they name must exist, and the facts they share with the code must match.
The strictest: **timecode never drifts**: every length and position comes from exact counts (decoded samples, the
video's own packets), held as integer frames, with tests pinning exact values.

## 4. Architecture

The browser runs the UI, detection (a worker) and editor-export writers; the local server stores uploads and runs
ffmpeg for probing, PCM, playback copies, scrub audio and media exports. Routes, pipelines and formulas are in
[SYSTEM_DESIGN.md](SYSTEM_DESIGN.md); the timeline in [TIMELINE.md](TIMELINE.md).

### Detection (pure, unit-tested)
1. Split the PCM into 10 ms windows; compute RMS and convert to dBFS.
2. A window is silent below **Threshold** (Phase 2, with AI on: also where VAD says non-speech).
3. Join silent windows into runs; drop runs shorter than **Minimum to strip**. Where a video runs on after its audio
   ends, the rest counts as silent.
4. Shrink each run by **Pre head** (its end) and **Post tail** (its start).
5. Snap edges to frames (the video's rate, or 1/100 s for audio).
6. Output `readonly Region[]` (`{ id, start, end }`, each a silence to remove) in integer frames.

### Reverse playback and scrub audio
Browsers only play media forward, so reverse and scrubbing use an `AudioWorklet` reading decoded 48 kHz samples,
with WebCodecs (or frame stepping) for reverse video. The full design is in
[REVERSE_PLAYBACK.md](REVERSE_PLAYBACK.md).

### Undo and redo (pure, unit-tested)
- `History<T> = { past, present, future }` with pure `commit`, `undo` and `redo`; `past` holds at most 200 entries.
- `T` is the edit document (the regions, and `added`: the ranges you added or marked silent), the detection settings,
  and the settings its regions were found with, snapshotted with structural sharing, so each entry costs only what
  changed.
- View state (playhead, selection, zoom, scroll, play state) stays out of history.
- One gesture is one entry: drags on the timeline and typed values render as a draft and commit once on release, Enter
  or blur; slider changes less than 600 ms apart are one entry.
- Slider changes are undoable, so re-detection never loses manual edits, and regions you added or marked silent
  stay through it.
- History is per session and cleared when a new file opens.

## 5. Features

**Core**
- Drag-and-drop or file picker; anything ffprobe reads that has an audio stream.
- Video preview above the timeline; audio files show their waveform, which seeks.
- One-track timeline: waveform, silences, SMPTE ruler, playhead, zoom and scroll.
- Large timecode that honors the file's start timecode and drop-frame.
- Sliders with number inputs: Threshold (dB), Pre head, Post tail, Minimum to strip (frames); results update live.
- **Fade audio at cuts** (a checkbox, on by default): every export blends each join with a 4-frame constant-gain
  crossfade centered on the cut, the shortest Final Cut accepts (#135). Media exports make it of the frames on either
  side of the cut, so the length and every timecode stay exactly the same. Audio-only files count their own timebase,
  hundredths, as frames, so their fades are 4 hundredths. A clip under 5 frames keeps hard cuts, since its blends would
  leave none of its own audio. Video stays a hard cut, and the preview keeps its hard skip (#137). Editor timelines
  carry the same crossfade as an audio transition (#135).
- **Volume meter** at the timeline's right edge (a Settings checkbox, on by default): L and R peak bars read from the
  analysis peaks at the playhead, so they follow play, reverse and scrubbing exactly, with the threshold marked on the
  scale. It shows the file's own level; the volume slider doesn't change it. Phones show a narrower one.
- Editing: select a region or the sound between, trim either's edges (they clamp, and an edge dragged into a
  neighbor joins it; nothing overlaps), delete a marker to leave that pause in (⌫), split a region or add a
  half-second one (B), mark a stray sound silent, undo/redo.
- Exports: Same as source · MP4 (H.264/AAC) · QuickTime (ProRes 422/PCM) · WAV · MP3 · Ogg · Premiere XML · Final
  Cut FCPXML · OpenTimelineIO (Resolve and other editors). QuickTime and WAV keep a PCM source's own sample format
  (16-, 24- or 32-bit, float included), so a float recording's peaks above full scale survive; other audio becomes
  24-bit PCM.

**Additions** (from Recut, TimeBolt and AutoCut, kept small)
- **Skip silences** beside the transport, to hear the result before cutting.
- **Silence stepper** (`‹ Silence 2 of 3 ›`) to jump between silences, and ↑/↓ to stop at every edge.
- **Reverse playback and scrubbing:** `J` plays genuinely backward; dragging plays the audio at the drag's speed
  and normal pitch, backward too; a frame step plays its frame.
- **Stats line:** silences marked, time removed, new length.
- **Presets:** save and recall slider settings.
- **Settings:** Appearance, Theme and Playback options.
- **Keyboard shortcuts** (DESIGN_SPEC §11) and a **shortcut editor** (DESIGN_SPEC §12).

**Playback copies for files the browser can't play**
1. Decided per file: the browser is asked about the probe's exact codec (`MediaCapabilities`, then `canPlayType`).
   A file that loads with no picture counts as unplayable, and so does one whose sound and picture start a frame or
   more apart (browsers disagree about playing it).
2. The copy is for playback only: H.264/AAC MP4 up to 1080p, made automatically in a background job with progress
   and Cancel, which closes the file. Detection and editor exports always use the original.
3. Frame-exact or nothing: same rate, frame count and start timecode, checked by counting frames.
4. ffmpeg can't read Blackmagic RAW or RED R3D; those get a clear message instead of a failed upload (#9).
5. Copies count toward disk use and the stale-file sweep; one encode at a time; hardware encoders when present,
   software as the fallback.

**Setup**
1. `pnpm setup:system` checks for the system packages `pnpm install` can't fetch: ffmpeg and ffprobe (version 6 or
   newer, required) and mkcert (optional, only for `pnpm dev:lan`). For anything missing it names what it's for,
   shows the install command for this system (Homebrew, apt, dnf, pacman or winget) and runs it only after a yes.
   mkcert defaults to no. It never installs a package manager, and in CI or a non-interactive shell it only reports.
2. `pnpm dev` and `pnpm start` refuse to start without ffmpeg and ffprobe 6+, and point to `pnpm setup:system`: the
   app can't work without them.
3. If the server still finds no ffmpeg, the page says so with the fix (DESIGN_SPEC §13) instead of failing on
   upload.

**Phase 2:** the [issues](https://github.com/apdesch/remove-silence/issues), such as VAD (#7), AAF (#2) and batch
processing (#12).

## 6. Edge cases

**Handled** (each has a test)
- Huge uploads stream to disk with a size limit and progress. Not media, no audio, unreadable, too large or empty
  uploads get short messages, and the folder is removed.
- Files shorter than a frame, with no pauses, or all silence: each view shows its default state.
- Export when nothing would change or nothing would be left: Export is disabled, with the reason on hover.
- Silence at the very start or end; pre head and post tail larger than a silence (the region drops out); trims that
  would overlap or invert (clamped to at least one frame).
- Several audio tracks: the first is used, and a badge on the timeline says so. Picking another is for Phase 2. A video
  that marks another track to play first plays from a playback copy holding only the first, since Chrome plays the
  marked one.
- Variable frame rate (phone video, screen recordings), found from the frames' own times: timecode uses the average
  rate, or 60 fps when that's under 23.9; video exports are evened out to it, and editor timelines use a standard rate,
  so all of them stay in sync.
- A recording that stores no length (some browsers' WebM): its length comes from its frames, and it plays from a
  playback copy.
- Sound and picture that start at different times: the first frame is zero, and the sound shifts to match it by whole
  samples, adding silence or leaving out sound from before the picture. A gap of a frame or more plays from a playback
  copy. Frames hidden by a trim aren't counted.
- A video whose keyframes are more than about a second apart (some web downloads and screen recordings) plays from a
  playback copy made in the background, since seeking it is slow enough to stall skips. The workspace opens without
  waiting, and playback moves to the copy at the next skip or pause.
- A float recording with corrupt samples (NaN or infinite): each one is read as silence everywhere, so detection,
  playback and exports carry on past it.
- An upload canceled after its last byte: the server removes the folder, since the page never learns its id.
- Drop-frame and non-drop, 23.976 and 24, and a non-zero start timecode.
- Exports are frame-accurate, so cuts re-encode (stream copy only cuts on keyframes).
- File names with spaces, unicode, `&` or `<` are escaped in XML and percent-encoded in file links.
- A file deleted while streaming, and requests the browser abandons, end cleanly.
- Closing the tab mid-export stops ffmpeg; temp files are swept at startup.
- Thousands of silences: only items near the view are drawn, with one tab stop for the track.
- A long file's maximum zoom stops short of the width where browsers give up scrolling.
- A full disk, while saving or decoding an upload, gets its own message instead of "unreadable".
- Background tabs with Skip silences; blocked storage; settings changed in another tab.
- Phones: the server is on the computer, so phones connect through opt-in `pnpm dev:lan` (HTTPS with the user's
  mkcert, a per-run token), since the default stays local-only.

## 7. Security

- The server binds to `127.0.0.1`; every route rejects non-local `Host`/`Origin` (DNS-rebinding guard).
- ffmpeg gets its arguments as an array, never a shell string; no user string becomes a flag.
- Copies and exports encode one at a time; every other ffmpeg and ffprobe run (reading uploads, sample streams)
  shares a cap of half the computer's cores (at least 2), and the rest wait their turn.
- Media IDs are UUIDv4, checked before any path join. Uploads live in a private per-user folder (DECISIONS #24).
- File type comes from ffprobe, not the extension. Uploads have a size limit; export requests are validated with zod.
- A strict CSP, `nosniff`, `frame-ancestors 'none'` and related headers (DECISIONS #26).
- Pinned versions; the VAD model will ship in `/public` with a checksum, never fetched at run time.

## 8. Testing

- **Unit (Vitest):** formatters never leak `NaN`/`undefined`/`Infinity`; shortcuts; theme contrast in every theme;
  RMS and region building; timecode round-trips; reducers and undo; every exporter; ffmpeg arguments.
- **E2E (Playwright):** fixtures from `scripts/makeFixtures.ts` with known timings, on desktop Chromium, a Pixel 7
  with touch, and an iPhone 15 on WebKit; every test asserts the page never shows `NaN`, `undefined` or `Infinity`.
  WebKit's Linux build plays media through GStreamer, so tests of volume and of ProRes playability skip it; those
  are checked in Safari by hand.
- `pnpm verify` runs typecheck, lint, knip and unit at once, then e2e, in the pre-push hook and in CI; the phones
  run only the device tests there, and `pnpm verify:devices` runs every test on every device (DECISIONS #126).

The schedule is in [ROADMAP.md](ROADMAP.md); the workflow in [CLAUDE.md](../CLAUDE.md); tools in
[TOOLING.md](TOOLING.md).
