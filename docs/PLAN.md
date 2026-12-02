# Remove Silence — Implementation Plan

Status: **DRAFT, awaiting approval.** No code is written until this plan and `DESIGN_SPEC.md` are approved.
App name: **Remove Silence** (personal tool, generic name).

## 1. Goal

A local, offline, single-user browser app. You open an audio or video file with spoken dialog, and it marks every
silent region on a one-track timeline. You adjust the regions, ripple-delete them, then export either media or an
NLE timeline. Think of it as DaVinci Resolve's *Remove Silence* as a standalone tool.

## 2. Decisions (confirmed)

| Topic | Decision |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript `strict` |
| Runtime | `next start` bound to **127.0.0.1 only**; no auth, no DB |
| Media engine | **Native ffmpeg/ffprobe** spawned by Next route handlers (must be on `PATH`, checked at startup) |
| Silence detection | RMS/dBFS analysis in a **Web Worker** on 16 kHz mono PCM, so slider changes update live |
| AI detection (opt-in, phase 2) | **Silero VAD** (ONNX, ~2 MB) via `onnxruntime-web`, local only, never loaded unless checked |
| NLE export | Premiere: FCP7 XML (xmeml) · Resolve: FCPXML · Final Cut Pro (current): FCPXML · OpenTimelineIO (`.otio`) · Avid: **CMX3600 EDL** · AAF in phase 2 (pyaaf2) |
| UI | Tailwind CSS v4 + shadcn/ui (Radix primitives) + **lucide-react** icons. Default theme green on gray (no purple) |
| Themes | Settings menu: Appearance (System/Light/Dark) plus 10 themes (Default, Everforest, Gruvbox, Catppuccin, Nord, One Half, Rosé Pine, Windows-like, macOS-like, Ubuntu-like) |
| Responsive | **Mobile-first**, every feature works from 320 px up, with touch editing on the timeline (see `DESIGN_SPEC.md` §7) |
| State | `useReducer` with pure reducers, immutable state, undo/redo as a snapshot stack. No extra state library |
| Tests | Vitest (unit), Playwright (e2e) using generated fixture media |
| Package manager | pnpm |

## 3. Code rules (enforced by ESLint where possible)

- **Arrow functions only.** No `function`, no classes.
- **One default export per module, declared first.** `const findSilentRuns = () => {}; export default findSilentRuns;`
  at the end of the file. No `export const`, no `export { a, b }`. Named exports are only for types and for what
  Next.js requires (`metadata`, `GET`, `POST`, `register`…). A constant lives in the module that uses it; it gets its
  own module only when two or more modules share real data or configuration (`defaultThemeId.ts`). Shared markup or
  styling becomes a tiny component, never a module holding only a class string.
- **A file has exactly the name of its default export:** `AppShell.tsx` exports `AppShell`, `useTheme.ts` exports
  `useTheme`, `findSilentRuns.ts` exports `findSilentRuns`. Folders are lowercase. Tests mirror the file they cover
  (`findSilentRuns.test.ts`).
- **Constants are camelCase** like everything else: `defaultThemeId`, `uploadFormats`.
- **Components are typed with `FC`:** `const AppHeader: FC<AppHeaderProps> = ({ fileName }) => …`.
- **One-line `if` when the body is one simple statement:** `if (!file) return null;`. Braces only for multi-line bodies
  (`curly: multi-or-nest`). If it won't fit in 80 columns, name the condition in a variable first.
- **80-column lines** (`max-len`; URLs, regexes and `eslint-disable` comments excepted). Wrap at natural points:
  parameters one per line, long conditions into named variables, long calls split into steps.
- **Short objects stay on one line:** up to 3 simple properties when it fits, `{ path: "/", label: "Home" }`.
  Four or more properties, or any long one, go one property per line. A single object in an array may hug the
  brackets: `return [{` … `}];`.
- **Trailing commas on everything that spans lines** (`comma-dangle: always-multiline`, the same as Prettier's
  default), plus `object-curly-spacing: always` and `no-trailing-spaces`.
- **Arrow bodies stay beside the arrow** (`implicit-arrow-linebreak`). If the body doesn't fit on the `=>` line, use
  braces and `return`:
  `const clamp = (value, minimum, maximum) => {` / `return Math.min(Math.max(value, minimum), maximum);` / `};`
- **Plain types, no TypeScript tricks.** No `as const`, no type assertions (`as Something`), no `satisfies`, no
  non-null `!`, and no derived types like `Extract<…>`, `ReturnType<…>` or `keyof typeof`. Write a named type and
  annotate the value or the function's return instead (`const modifierOrder: readonly Modifier[] = …`). `readonly`
  is fine wherever data is read-only. The only assertions left bridge Node's and the browser's two `ReadableStream`
  types and the worker's global scope, each with a one-line reason. Enforced by lint.
- **Few ternaries.** Prefer an early return, or `&&` in JSX. A ternary is fine for a simple choice between two values
  (`isDark ? "light" : "dark"`), never nested, never to pick between blocks of JSX.
- **Clear names.** Write names out: `makeFile`, `appendEmoji(text)`, `regions`, `index`. No single letters (`id-length`;
  only `_`, `x`, `y` are allowed). Widely known short forms like `ctx` are acceptable but spelled-out names are preferred.
- **Functional, pragmatically.** Pure functions with no side effects outside their own scope.
  - Prefer `map`/`filter` for simple, single-step transforms; leave those as they are.
  - Use `for...of` when a loop reads clearer than `reduce` or index tricks (pairing, cursors, building a result
    with early decisions), and on hot paths (DSP over PCM, canvas drawing). Don't force a `while` loop.
  - Mutating **local** variables inside a function is fine: `let` counters, `push` onto a local result array, a
    local `Set`.
  - **Never mutate arguments or shared data.** Domain data in `lib/` (regions, timelines, history, PCM) is typed
    `readonly`, so mutating it is a compile error, and `no-param-reassign` (with `props`) blocks reassigning
    parameters or their properties. Component props and state use plain types; React already treats them as
    read-only.
  - **Module-level `let` stays banned** (`functional/no-let` with `allowInFunctions`).
- **Functions do one job.** If describing it needs an "and", split it. A coordinating function's one job is calling
  named steps in order (`storeUpload`, `parseProbeOutput`). Extract only when the piece earns a meaningful name, not
  one-line wrappers. Logic (`.ts`) is held to `max-lines-per-function` (20), `max-statements` (8) and `complexity` (8).
  Components (`.tsx`) are exempt: split a component when a piece has its own meaning, never to satisfy a counter.
- **Coordinator style** (the model is `lib/server/storeUpload.ts`):
  ```ts
  const storeUpload = async (request: Request) => {
    const maxBytes = readUploadLimit();

    const rejected = checkRequest(request, maxBytes);
    if (rejected) return rejected;

    const saved = await saveSource(request, maxBytes);
    if (!saved.ok) return saved;

    const inspected = await inspectSource(saved.id, saved.source);
    if (!inspected.ok) return fail(inspected.error);

    return recordMedia(request, saved, inspected.info);
  };
  ```
  Each step is named for what it does, returns `{ ok, … }` or a failure, and cleans up after itself. A blank line
  separates steps. The coordinator holds no validation, cleanup or object building of its own.
- **Long Tailwind class lists** go in a named single-string constant in the component's own file
  (`const triggerClassName = "inline-flex size-8 …";`). `max-len` skips class strings.
- **Timecode never drifts (strict).** Lengths and positions come from exact counts: ffmpeg's decoded samples for audio,
  the video track's counted frames for video, held as integer frames. Container durations and the browser's media
  clock are estimates and are never the source of a length. Audio-only playback streams ffmpeg's decoded WAV, so
  playback, detection and export agree to the sample. Timing changes ship with tests that pin exact values.
- **Comments: only a why.** No JSDoc, no comment blocks, no comment that restates a name. A comment states a *why* the
  code can't show (a browser or ffmpeg quirk, a floating-point trap, a platform bridge, a decided trade-off).
  What each file is for lives in `docs/CODE_MAP.md`, one line per file, updated in the same commit as the file; a
  unit test fails if a file is missing.
- **Performance.** Think about cost: memoize derived data, keep hot paths allocation-light, and draw the waveform on canvas.
  React Compiler (`reactCompiler: true`) is enabled with the first components (milestone 4) to remove needless re-renders.
  Any component found re-rendering for no reason is a bug to fix (checked with React DevTools Profiler).
- **Graceful failure.** The user never sees `NaN`, `undefined`, `Infinity`, a stack trace or a long raw error string. Every
  view has a default/empty state (for example "Please add a media file"). See `DESIGN_SPEC.md` §13.
- **No dead code.** `knip` catches unused files, exports and deps.

## 4. Architecture

```
Browser (React)                                Local Next.js server (127.0.0.1)
────────────────                               ─────────────────────────────────
Upload file ──── POST /api/media (stream) ───▶ save to OS tmp/<uuid>/, ffprobe → metadata
                ◀── { id, duration, fps, startTC, hasVideo, sampleRate }
<video>/<audio> ◀── GET /api/media/:id (Range) ─ stream original file
PCM for analysis ◀─ GET /api/media/:id/pcm ──── ffmpeg → 16 kHz mono f32le
Worker: RMS → regions (live on slider change)
[opt] Worker: Silero VAD → speech mask
Edit timeline (pure reducer, undo/redo)
Export ───────────── POST /api/export ────────▶ ffmpeg trim/concat (re-encode)  → file download
                                               or pure TS writer → XML / FCPXML / EDL
DELETE /api/media/:id on close ──────────────▶ rm tmp dir (also swept on startup)
```

### Detection algorithm (pure, unit-tested)
1. Frame the PCM into windows (10 ms) and compute RMS, then convert to dBFS.
2. A window is silent if its dBFS is below **Threshold**. With AI on, it is also silent where the VAD says non-speech (logical OR, configurable).
3. Merge contiguous silent windows into runs, and drop runs shorter than **Minimum to strip**.
4. Shrink each run by **Pre head** (at its end, before speech starts) and **Post tail** (at its start, after speech ends).
5. Snap edges to frame boundaries (video fps, or 1/100 s for audio-only).
6. Output `readonly Region[]` (`{ id, start, end, state: 'remove' | 'keep' }`), with times in **integer frames** to avoid float drift.

### Reverse playback and scrub audio
Browsers only play media forward (`playbackRate < 0` works in Safari alone), so reverse and scrub audio don't go
through `<video>`:
1. **Audio:** an `AudioWorklet` reads decoded samples at any speed and direction, interpolating between samples, so
   reverse, 2×/4× shuttle and drag-scrubbing all come out as continuous, genuinely reversed sound. It listens to a
   48 kHz stream fetched in chunks around the playhead (the 16 kHz detection PCM is too dull to listen to, and a
   two-hour file shouldn't sit in memory whole).
2. **Video:** while the worklet plays in reverse, WebCodecs decodes a run of frames forward and shows them backward
   on a canvas, kept in step with the worklet's position. Packets come from an ffprobe index and byte ranges of the
   original file. Where WebCodecs or the codec isn't supported, the element steps backward frame by frame instead.
3. **Handover:** forward playback at 1× stays on `<video>`. Pressing `J`, shuttling past 1× or grabbing the playhead
   hands control to the worklet at the same sample; letting go hands it back. Short fades on each side keep the
   switch click-free.
4. The playback position is one shared value, so the timecode, playhead and waveform never disagree about where
   playback is.
5. **Spec first.** Before any of this is built, `docs/REVERSE_PLAYBACK.md` explains how it works in enough depth to
   learn from and to share outside this project. The user approves it before the build starts.

### Undo / redo (pure, unit-tested)
- A generic, immutable `History<T> = { past: readonly T[]; present: T; future: readonly T[] }` with three pure
  functions: `commit(h, next)` pushes `present` onto `past` and clears `future`; `undo(h)` and `redo(h)` move one step.
  `past` is capped at 200 entries (the oldest are dropped).
- `T` is the **edit document**: `{ settings, regions, cuts }`. `settings` holds the slider values and AI flag, `regions`
  the marked silences, and `cuts` the list of kept source ranges after a ripple delete.
  It is snapshotted, not diffed. Because state is immutable, unchanged arrays and objects are shared between snapshots
  (structural sharing), so each entry costs only what changed. Even thousands of regions are a few KB.
- **View state is not in history**: playhead, selection, zoom, scroll and play state live outside it, so undo never jumps the view around.
- **One gesture is one entry.** While you drag a trim handle or slider, a transient `draft` renders live and nothing
  is committed. On pointer-up, Enter or blur, the result is committed once. Typed slider values commit on Enter or blur.
- **Slider changes are undoable.** Re-running detection replaces the regions, so manual edits would otherwise be lost.
  One undo brings back the previous settings and your edited regions.
- **Ripple delete is a single entry.** Source media is never modified. It writes `cuts`, and the timeline renders the
  condensed sequence. Undo restores the marked, un-cut timeline.
- Undo/redo buttons are disabled when `past` or `future` is empty. History lives in memory for the session
  (cleared when a new file is opened).
- Why snapshots instead of command objects with inverse operations: there's no inverse logic to get wrong, it's
  trivial to test, and immutability makes it cheap.

### Folder layout
One default export per file, with the file named exactly after it (`findSilentRuns.ts`, `AppShell.tsx`). Folders group by area:
```
app/                    layout.tsx, page.tsx, api/…/route.ts
components/             shell/, media/, settings/, theme/, ui/ (Radix wrappers), editor/ and panels/ to come
lib/
  detect/               findSilentRuns.ts, computeWindowLevels.ts, detectSilence.ts …        (pure)
  timeline/             timelineReducer.ts, trimRegion.ts, computeKeptRanges.ts …            (pure)
  history/              createHistory.ts, commit.ts, undo.ts, redo.ts …                      (pure)
  shortcuts/            defaultKeymap.ts, normalizeCombo.ts, findConflict.ts …               (pure)
  theme/                themes.ts, contrastRatio.ts, buildThemeCss.ts …                      (pure)
  timecode/             framesToTimecode.ts, timecodeToFrames.ts, frame-rate helpers         (pure)
  format/, errors/      safe formatters and user-facing messages                            (pure)
  export/               fcp7-xml, fcpxml, edl, ffmpeg arguments (to come)                     (pure)
  server/               runTool.ts, storeUpload.ts, streamSource.ts …                        (side effects)
workers/                analysis.worker.ts
tests/unit, tests/e2e, tests/fixtures (generated by script, not committed binaries)
```

## 5. Features

**Core (v1)**
- Drag-and-drop or file picker. Formats: anything ffprobe accepts that has an audio stream.
- Video preview above the timeline (audio-only files show their waveform, which doubles as the seek bar).
- One-track timeline: waveform, silent regions highlighted, SMPTE ruler, playhead, zoom and scroll.
- Large SMPTE timecode display. Honors the source start TC from metadata and drop-frame.
- Sliders, each with a numeric input: Threshold (dB), Pre head, Post tail, Minimum to strip (frames). Results update live.
- Timeline editing: select a region, trim either edge by dragging (never past a neighbor: edges clamp, nothing
  overlaps), toggle **Keep** (T) so it won't be cut, **delete a clip** detection kept (a pop or noise burst),
  delete a region marker (⌫), **Ripple delete all** marked regions (⇧⌫) or keep the gaps (**Leave gaps** toggle;
  ripple is the default), trim kept clips' edges afterward without overlap, undo/redo (Ctrl+Z / Ctrl+Shift+Z).
- Exports: Same as source · MP4 (H.264/AAC) · QuickTime (ProRes 422 / PCM) · WAV · MP3 · Ogg (Vorbis) ·
  Premiere XML · Resolve FCPXML · Final Cut Pro FCPXML · OpenTimelineIO · Avid EDL.

**Recommended additions (found in Recut / TimeBolt / AutoCut, kept small)**
- **Skip silences** toggle beside the transport. Playback jumps over marked regions so you can hear the result before cutting.
- **Silence stepper** (`‹ Silence 2 of 3 ›`, beside the transport) and ↑/↓ shortcuts to jump between silences
  (`DESIGN_SPEC.md` §8).
- **Real reverse playback and tape-style scrubbing.** `J` plays the audio genuinely backward (2×, 4× on repeat),
  and dragging the playhead plays the audio at the drag's speed and direction, backward included, like spinning a
  record by hand. No stuttering forward snippets. See "Reverse playback and scrub audio" in §4.
- **Stats line**: silences marked, time removed, new length.
- **Presets**: save and recall slider settings (localStorage).
- **Settings menu** (gear): Appearance and Theme. Themes are token sets only (see `DESIGN_SPEC.md` §3).
- **Keyboard shortcuts**: full list in `DESIGN_SPEC.md` §11.
- **Shortcut editor** (Settings → Keyboard shortcuts…, or `?`): searchable table, click to record new keys, conflict
  warning with Replace/Cancel, up to 2 bindings per action, per-row and global reset (`DESIGN_SPEC.md` §12).

**Phase 2 (not in v1)**: Avid AAF (pyaaf2), multi-file batch, Whisper filler-word detection.

**Proxies for files the browser can't play (v1, Sprint 4).** Accept anything ffmpeg can read, even when the browser can't
play it (ProRes, DNxHD/DNxHR, 10-bit HEVC, MXF, AVI…), by making a lightweight playback copy.
1. **Decide per file, not by extension.** After upload, the client asks the browser whether it can play the file's
   actual codecs (`MediaCapabilities.decodingInfo`, with `canPlayType` as a fallback) using the probe's codec, profile
   and bit depth. Playable files open as today; the rest get a proxy automatically, with no prompt (`DESIGN_SPEC.md` §10). A file
   that loads but never shows a picture (video width stays 0) counts as unplayable too.
2. **The proxy is for playback only.** H.264/AAC MP4 at up to 1080p, made by ffmpeg in a background job with a
   progress bar and Cancel. Detection keeps reading the original's audio, and NLE exports always point
   at the original file and its timecode.
3. **Frame-exact or nothing.** The proxy keeps the original's frame rate and frame count, never drops or duplicates
   frames, and carries the start timecode, so the strict timecode rule (§3) holds. A test compares frame counts.
4. **Know the limits.** ffmpeg can't read Blackmagic RAW or RED R3D (they need vendor SDKs). Those files get a
   clear message with a way forward instead of a failed upload.
5. **Real-world care:** proxies count toward disk use and the stale-file sweep; one transcode at a time, queued;
   hardware encoders where ffmpeg finds them, with software encoding as the fallback.

## 6. Edge cases to handle

- No audio stream: show a clear error. Multiple audio streams: pick the first and offer a selector.
- Entire file silent, or no silence found: show an empty state with a hint to raise or lower the threshold.
- Region at the very start or end of the file, regions overlapping after trims (merge or clamp), zero-length regions (drop).
- Variable-frame-rate video (phones): detect via ffprobe, warn, and use the average rate for TC and XML.
- Drop-frame (29.97/59.94) vs non-drop TC, 23.976 vs 24, and a non-zero source start TC.
- Long files (2h+): stream the PCM (16 kHz mono f32 is about 230 MB/hour, so render a downsampled peak cache) and virtualize waveform drawing on canvas.
- Huge uploads: stream to disk, enforce a configurable size limit, report progress.
- Exports are **frame-accurate**, so cuts re-encode. Stream copy only cuts on keyframes, so it is not offered as "accurate".
- Filenames with spaces, unicode, `&` or `<` are escaped in XML/EDL. EDL reel names are truncated per spec.
- Phone use: the server runs on your computer, so a phone reaches it only over the LAN. That requires binding beyond
  127.0.0.1, which is **opt-in** (`--lan` flag) with a printed one-time token, because the default stays local-only.
  It's served over HTTPS (a certificate from the user's own mkcert, whose root is trusted once on the phone), because
  iPhone Safari runs AudioWorklet only on a secure page.
  The responsive layout also covers narrow desktop windows and tablets.
- Browser tab closed mid-export: kill the ffmpeg child process. Temp files are swept on startup.

## 7. Security

- Server binds to `127.0.0.1` only. Route handlers reject non-local `Host`/`Origin` headers (DNS-rebinding guard).
- ffmpeg is launched with `spawn(cmd, argsArray)`, **never** a shell string. No user string ever becomes a flag.
- Media IDs are UUIDv4, validated by regex before any path join (path traversal guard). Files live in `os.tmpdir()/remove-silence/`.
- File type is decided by ffprobe, not by extension. Upload size limit. Export parameters validated with a schema (zod).
- Strict CSP, `X-Content-Type-Options`, and `COOP/COEP` (needed for onnxruntime-web threads).
- `pnpm audit` plus pinned versions. The VAD model is shipped in `/public` with a checksum, with no runtime CDN fetch, so the app is fully offline.

## 8. Testing

- **Unit (Vitest)**: safe formatters (NaN/Infinity/negative/undefined inputs never leak into text), shortcut combos (normalize, layout cases, reserved, conflicts, merge and validate overrides), theme contrast (every theme × light/dark meets WCAG), rms, region building (threshold, min strip, head/tail, merge, clamp), SMPTE conversions (DF/NDF
  round-trip), reducer actions and undo/redo, each exporter (snapshot plus structural assertions), ffmpeg arg builder.
- **E2E (Playwright)**: fixtures generated by `scripts/makeFixtures.ts` (tone–silence–tone with known timings, video + audio).
  Projects: desktop Chromium and **mobile emulation (Pixel 7)** with touch events. WebKit + iPhone 15 are added once
  WebKit's system libraries are installed (`sudo pnpm exec playwright install-deps webkit`).
  Every e2e test also asserts the page text never contains `NaN`, `undefined` or `Infinity`.
  Flows: reassign a shortcut (free, conflict → Replace, reserved → rejected) and confirm it works and survives reload; open file, regions match expected frames, adjust slider and see counts change, keep/trim/delete,
  ripple delete, then export each format (assert file is produced, ffprobe duration matches, and XML/EDL parse).
- CI script: `pnpm verify` runs typecheck, lint, knip, unit tests and e2e.

## 9. Milestones

Scheduled as four one-week sprints with daily commits in `ROADMAP.md`.

1. Scaffold: Next + TS strict + Tailwind + lint rules + Vitest + Playwright + knip + `git init`.
   (shadcn is initialized in milestone 4 with the first component, so no unused deps land early.)
2. Pure core: timecode, detection, timeline reducer, plus unit tests.
3. Server: upload, probe, range stream, PCM endpoint, temp cleanup, security guards.
4. UI shell per design A (Classic NLE, mobile bottom sheet): layout, settings menu with Appearance + 10 themes, detection panel, transport, timecode.
5. Timeline: waveform canvas, ruler, regions, playhead, zoom, selection, trim, keep, delete, undo.
6. Ripple delete, skip-silence preview, stats, keyboard shortcuts and the shortcut editor.
7. Exports: media (ffmpeg), then FCP7 XML, FCPXML (Resolve and Final Cut Pro), OpenTimelineIO and EDL, each verified by importing into the real NLEs (you).
8. Silero VAD opt-in (moved to phase 2: see ROADMAP's backlog).
9. Hardening: edge cases, e2e suite, `/security-review`, `/code-review`, accessibility pass.

## 10. Workflow

- Git from step 1. **I never commit without showing you the diff first.** Conventional commit messages.
- **Small commits**: each milestone lands as several focused commits (one concern each, roughly ≤ 10 files and
  ≤ 300 hand-written lines), each reviewed separately. Lockfile changes are flagged as generated.
- Before each commit: `pnpm verify`, `/code-review`, and `/security-review` on milestones 3 and 7.

## 11. Recommended skills and agents

- `vercel:nextjs`, `vercel:shadcn`, `vercel:react-best-practices`: load during milestones 1, 4 and 5.
- `/code-review` (per milestone), `/security-review` (server and export milestones), `/simplify` (keeps code light).
- `run` skill, to launch and drive the app when verifying UI changes.
- A **pre-commit hook** (via `update-config`, or `lefthook`) that runs `pnpm verify` so nothing unverified gets committed.
- Later, a small **project skill** ("nle-formats") capturing FCPXML/xmeml/EDL rules we verify against real NLEs, so future edits don't regress (made with `skill-creator`).
