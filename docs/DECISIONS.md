# Decision log

Short records of notable decisions: what we chose, what we considered instead, and why. Newest last.
Add an entry whenever a decision changes the product, the architecture, the tooling or the code rules.
If a decision is reversed, add a new entry and mark the old one **Superseded by #N**.

---

## 1. Local Next.js server bound to 127.0.0.1
**Chose:** Next.js (App Router) running locally, listening on 127.0.0.1 only. No auth, no database.
**Considered:** a fully static browser app; an Electron/Tauri desktop app.
**Why:** a local server can run native ffmpeg and stream large files, while the UI stays a normal web app. Binding to
localhost keeps it private without needing auth.

## 2. Native ffmpeg instead of ffmpeg.wasm
**Chose:** spawn the system's `ffmpeg`/`ffprobe` from route handlers (args array, never a shell).
**Considered:** ffmpeg.wasm in the browser.
**Why:** native is far faster, handles multi-GB files and ProRes, and needs no ~30 MB download. The cost is a required
install, which the app checks at startup and reports clearly.

## 3. Silero VAD for opt-in AI detection
**Chose:** Silero VAD (about 2 MB ONNX) running locally, only when the user ticks the box.
**Considered:** Whisper via transformers.js; VAD now and Whisper later.
**Why:** VAD answers exactly "is this speech?" and is small and fast. Whisper is heavy, invents words in silence and
has looser timestamps. Whisper stays in the backlog for filler-word detection.

## 4. Avid via EDL now, AAF later
**Chose:** CMX3600 EDL for Avid in v1; AAF in phase 2 via pyaaf2.
**Considered:** AAF now through Python; writing an AAF writer in TypeScript.
**Why:** Avid imports EDL today. There's no maintained JS AAF writer, and hand-writing the compound-file format is large
and risky.

## 5. Design A, Classic NLE
**Chose:** settings sidebar, video above, full-width timeline; bottom sheet on phones. Neutral gray dark mode, green
accent, no purple.
**Considered:** B (single focused column), C (inspector plus region list).
**Why:** it matches the NLE layout the user works in daily. Purple and blue-tinted grays were rejected on look.

## 6. Themes are token sets only
**Chose:** 10 themes (Default, Everforest, Gruvbox, Catppuccin, Nord, One Half, Rosé Pine, Windows-, macOS- and
Ubuntu-like), each a light and dark set of CSS variables, picked with a separate Appearance setting.
**Considered:** light/dark only; per-component theme logic.
**Why:** components never branch on theme, so adding a theme is data. A contrast test guards every set.

## 7. Core logic written from scratch
**Chose:** our own silence detection, timeline, undo and exporters.
**Considered:** wavesurfer.js for waveform and regions; silence-detection libraries.
**Why:** the user wants to understand how the app works. Detection is about 85 lines. wavesurfer keeps its own mutable
region state, which would fight our single immutable document and undo.

## 8. Libraries only for big or risky problems
**Chose:** ffmpeg, shadcn/Radix (accessible primitives), zod (validating external data), onnxruntime (AI model).
**Considered:** more libraries for convenience.
**Why:** each of these solves something large, standardized or security-sensitive. Everything else stays small and
readable in the repo.

## 9. Times stored as integer frames
**Chose:** regions and cuts in whole frames; frame rates as exact fractions (24000/1001).
**Considered:** float seconds.
**Why:** floats drift over long timelines and NLE exports need frame-exact edits.

## 10. Drop-frame displayed the way NLEs do
**Chose:** `HH:MM:SS;FF` with frames 00–59 at 59.94, verified against every frame of a 24-hour day.
**Considered:** ST 12-1's frame-pair encoding for 50/60 fps.
**Why:** Premiere, Resolve and Avid all display 00–59; matching them avoids confusing the user.

## 11. One immutable edit document with snapshot undo
**Chose:** `useReducer` with pure reducers; undo as a capped stack of snapshots (structural sharing). View state
(playhead, zoom, selection) stays out of history.
**Considered:** Zustand or Redux; command objects with inverse operations.
**Why:** no extra library, no inverse logic to get wrong, and immutability makes snapshots cheap.

## 12. Localhost guard as a route wrapper, not proxy.ts
**Chose:** every API route wraps its handler in `withLocalGuard` (Host, Origin and Sec-Fetch-Site checks); a test fails
if one doesn't.
**Considered:** a single `proxy.ts`.
**Why:** Next 16's proxy buffers request bodies in memory up to 10 MB, which would break video uploads.

## 13. Uploads stream to private temp folders
**Partly superseded by #24** (the folder's location and checks).
**Chose:** raw request body streamed to `tmp/remove-silence/<uuid>/source` (0700/0600, write-once), a 64 GiB default
limit, then ffprobe decides whether to keep it.
**Considered:** multipart form uploads; buffering in memory.
**Why:** streaming handles huge files with flat memory, and a UUID folder makes path traversal impossible.

## 14. Startup sweep removes uploads older than 24 hours
**Chose:** delete only UUID-named media folders untouched for 24 hours.
**Considered:** wiping everything at startup.
**Why:** a restart mid-session shouldn't delete the file being edited.

## 15. Code style enforced by lint
**Chose:** arrow functions only; declare first, then export (default export for single-export files); one-line `if`s;
written-out names; 80-column lines; arrow bodies beside the `=>` or in braces with `return`; one property per line for
2+ properties; no trailing commas; short, rare comments.
**Considered:** Prettier; leaving style to review.
**Why:** this is how the user writes JavaScript. Lint makes it automatic and keeps reviews about behavior.

## 16. Functions do one job
**Chose:** coordinators read as named steps with early returns (the `storeUpload` style). App functions are capped at
20 lines, 8 statements and complexity 8.
**Considered:** no limits; documenting long functions instead.
**Why:** short, named steps are easier to read, test and review than one long function.

## 17. Pragmatic functional style
**Chose:** prefer `map`/`filter`, allow `for...of` where clearer or hot, allow local mutation, never mutate arguments or
shared data, no module-level `let`. Arguments are protected by `readonly` types and `no-param-reassign`.
**Considered:** the stricter rule set (no loops, no `let`, no mutation at all).
**Why:** pairing and cursor logic read better as loops. `functional/immutable-data` was dropped because it can't tell a
local array from shared data.
**Supersedes:** the original "no loops, no mutation" rule.

## 18. Hover docs in documented entry files (superseded by #35)
**Chose:** one `index.ts` per area that re-exports its public functions with descriptions and `@example`s; a lint rule
makes other code import through it.
**Considered:** a separate `.d.ts`; JSDoc directly on each function.
**Why:** VS Code reads hovers from the declaration, so a parallel `.d.ts` would be ignored. Entry files give the same
hovers and keep implementation files comment-free.

## 19. Small commits on day branches
**Chose:** one concern per commit (typo fixes and small tweaks get their own), a branch per day, merged with `--no-ff`
after review, real timestamps.
**Considered:** one commit per milestone; backdated commits.
**Why:** each commit is easy to review, and `main` reads like merged PRs.

## 20. Exact dependency versions
**Chose:** `saveExact` in `pnpm-workspace.yaml`; every version pinned.
**Considered:** caret ranges; `save-exact` in `.npmrc`.
**Why:** reproducible installs. pnpm 12 ignores the `.npmrc` setting.

## 21. Test media generated, not committed
**Chose:** `scripts/makeFixtures.ts` builds tone/silence files from timing data, before the e2e suite and on
`pnpm fixtures`.
**Considered:** committing sample files.
**Why:** no binaries in git, and the same data that builds the files tells the tests where the silences are.

## 22. Git hooks without a hook manager
**Chose:** plain shell scripts in `.githooks/`, enabled by `git config core.hooksPath` in the `prepare` script.
pre-commit runs typecheck, lint, knip and unit tests; pre-push runs `pnpm verify` and fails on any build warning.
**Considered:** husky or lefthook; a Claude Code-only hook; the full verify on every commit.
**Why:** no extra dependency, and git hooks guard everyone's commits, not just Claude's. Splitting fast checks
(commit) from the build and e2e run (push) keeps commits quick while still catching build warnings, which `verify`
alone lets through.

## 23. Worker logic as a pure function
**Chose:** `handleAnalysisRequest(state, request)` returns the new state, the reply and the buffers to transfer;
`workers/analysis.worker.ts` only connects it to `message` events. The waveform cache is a min/max pyramid with a 10 ms
base level, halved per level.
**Considered:** logic inside the worker's message handler; a single fixed-resolution waveform.
**Why:** a pure function is unit-tested without a browser, and the worker shrinks to a few lines. The pyramid keeps
drawing cost flat at any zoom, and transferring its buffers avoids copying them back to the page.

## 24. Per-user, checked media folder
**Chose:** uploads live in `<tmp>/remove-silence-<uid>` (or `MEDIA_ROOT`). Before each use the folder is created
private if missing, tightened if others can read it, and refused if it's a symlink, not a folder, or owned by another
user. End-to-end tests use their own folder, emptied before each run.
**Considered:** the shared `<tmp>/remove-silence` from #13.
**Why:** on a multi-user machine another account could pre-create the shared folder and read uploads. Found in the
Sprint 2 security review.

## 25. GitHub with issues and pull requests after the app works
**Chose:** once the app works end to end (after Sprint 4), push to GitHub, track work as issues and merge every change
through a pull request with required CI. Day branches become pull requests.
**Considered:** staying local with day-branch merges; moving to GitHub straight away.
**Why:** it mirrors a real team's workflow and adds CI and an issue history. Waiting for a working app keeps the early
churn out of the public history. Repository name and visibility are confirmed before publishing.

## 26. A fixed CSP instead of nonces
**Chose:** security headers from `next.config.ts` on every route: a CSP allowing only this app (`frame-ancestors 'none'`,
`connect-src 'self'`, `media-src 'self' blob:`, inline scripts allowed, `eval` in development only), plus
`X-Frame-Options: DENY`, `nosniff`, `no-referrer` and a restrictive `Permissions-Policy`. No
`upgrade-insecure-requests`, because the app runs on plain http at 127.0.0.1.
**Considered:** per-request nonces through `proxy.ts`, as Next's guide recommends for strict CSPs.
**Why:** nonces force dynamic rendering of every page and add proxy plumbing, to defend against injected scripts in a
local app that never renders user-written HTML. The real risk found in review was clickjacking, which
`frame-ancestors` closes.

## 27. Hand-written shadcn-style menu on one Radix package
**Chose:** `@radix-ui/react-dropdown-menu` plus `lucide-react`, with the shadcn-style wrappers written by hand in
`components/ui/` to our lint rules. Theme state lives on `<html>` (`data-theme`, `data-appearance`, `.dark`/`.light`),
read through `useSyncExternalStore` with a `MutationObserver`, and saved to localStorage. An inline script applies the
saved values before first paint.
**Considered:** the shadcn CLI (rewrites `globals.css`, adds `components.json`, `clsx` and `tailwind-merge`); the
all-in-one `radix-ui` package (about 1,100 more lockfile lines for primitives we don't use); React state plus an effect.
**Why:** one small dependency for the hard part (focus, keyboard, dismissal), nothing unused. Keeping the DOM as the
single source means the inline script, the menu and the upcoming header toggle can't disagree, and there's no
hydration mismatch.

## 28. Section error boundaries with Next's `catchError`
**Chose:** `catchError` from `next/error` (stable since Next 16.3) wraps each editor section, so a crash in one shows
"Something went wrong in the timeline." with Try again, and the rest of the app keeps working.
**Considered:** a hand-written React error boundary (needs a class component, which our rules ban), and
`react-error-boundary` (a dependency that wraps the same class).
**Why:** it's a plain function, ships with Next, and its `retry()` keeps state outside the failed section.

## 29. Code conventions follow the user's own React style
**Chose:** `FC`-typed components; one default export per file, with the file named exactly after it (`AppShell.tsx`); camelCase constants;
short objects on one line; trailing commas on multi-line lists; few ternaries; size caps on logic only, with components split by meaning; plain types
for props and state; long class lists as named single-string constants.
**Considered:** keeping the stricter rules from Sprints 1–3 (multi-line objects from 2 properties, size caps on
components, `export { a, b }` helper modules, `Readonly<>` everywhere), and kebab-case file names as in
`next-portfolio`. The user chose file names that match the export, as in `react-portfolio`.
**Why:** the user reviews every file and wants it to read like code they wrote. These match their own projects
(`react-portfolio`, `next-portfolio`). The stricter rules forced splits and line breaks that made code longer
without making it clearer.

## 30. Playback timecode follows the file
**Chose:** the timecode uses the video's own frame rate and starts at the file's embedded timecode (drop-frame when the
file says so). Audio-only files count hundredths of a second (`00:00:12:34`), the same step their edges snap to. The
current frame is read every animation frame while playing, and a file the browser can't decode shows a short notice
while detection and export keep working. Audio-only files show their waveform on the theme's muted surface, in
the theme's wave and accent colors, with a playhead. Clicking, tapping or dragging the waveform seeks (as in Premiere's source monitor); the peaks come
from the same worker detection will use.
**Considered:** always starting at `00:00:00:00`; a fixed 30 fps clock for audio; using only the `timeupdate` event.
**Why:** editors match the timecode they see against their NLE, so it has to agree with the source. `timeupdate` fires
only about four times a second, which skips frames on screen.

## 31. Real reverse playback through Web Audio
**Chose:** reverse shuttle and drag-scrubbing play genuinely reversed, continuous audio from an `AudioWorklet` reading
decoded samples at any speed and direction, with frame-stepped reverse video and a click-free handover to and from
`<video>` for normal playback (PLAN.md §4).
**Considered:** a negative `playbackRate` (only Safari supports it); jumping back a frame and playing a short forward
snippet at each stop, which is how most web editors fake it; full WebCodecs reverse video from the start.
**Why:** the user wants reverse to sound like a record spun backward, the way a desktop NLE behaves, and it should
work in every browser. Audio carries the meaning in speech edits, so it gets the real treatment first. Smooth
reverse video is worth doing, but costs far more memory and code, so it waits. A standalone spec
(`docs/REVERSE_PLAYBACK.md`) comes first, because the user wants to understand the technique and share it.

## 32. A silence stepper instead of transport buttons
**Chose:** silence navigation is its own pill beside the transport, `‹ Silence 2 of 3 ›`, shown only once detection
has found silences. The transport keeps three buttons (frame back, play, frame forward); start and end are Home/End.
**Considered:** prev/next buttons inside the transport (they read as go-to-start/end and sat disabled for days); an
NLE-style second group of marker buttons; arrows in the timeline header.
**Why:** the word and the counter leave no doubt about what the arrows do and show how far through the review you
are. Keeping it apart from playback matches how NLEs separate marker navigation, and it stays near Play for quick
one-by-one review.

## 33. Timecode comes from exact counts, never estimates
**Chose:** audio-only files are decoded once by ffmpeg into a WAV at upload. Its exact length replaces the
container's duration and the player streams it. A video's length is its own frame count, from packets counted while
probing (exact in MP4, MOV and WebM alike), not the container length, which follows the longest track. Made a strict
rule in CLAUDE.md and PLAN.md §3.
**Considered:** keeping ffprobe's container duration and the browser's own decoding of the original file.
**Why:** the same MP3 showed 00:00:09:00, 00:00:09:02 and 00:00:09:07 on different uploads. Its container claims
9.038 s, but the real decoded audio is 9.000 s (the rest is encoder padding), and browsers estimate MP3 length and
position differently on each load. Video files had the same flaw in their totals whenever audio ran past the picture.
NLE exports depend on exact frames, so timing has one source: ffmpeg's exact counts.

## 34. Edits never overlap; ripple by default; stereo in two lanes
**Chose:** region and clip edges clamp to their neighbors and the file's ends, so a trim never shortens, merges or
overwrites anything else. Ripple delete is the default, with a Leave gaps toggle; after a cut, clip edges ripple
later clips (ripple mode) or stop at the neighbor (gaps mode). The track shows a Mono/Stereo badge and two lanes
for stereo; 3+ channels show one mixed lane. A clip detection kept can be deleted, which marks its range for removal
without covering its neighbors.
**Considered:** merging regions an edge is dragged into (what trimRegion did); ripple only; showing every channel.
**Why:** dragging one edge silently changing another region is the kind of surprise an editor never expects. Gaps
let editors tighten by hand in their NLE. Two lanes show who is talking on a two-mic interview, while more than two
lanes become unreadably thin.

## 35. A code map instead of doc comments
**Chose:** no JSDoc and no header comments. `docs/CODE_MAP.md` gives every source file one plain line (what it's for,
where it fits), opens with the main flows, and is updated in the same commit as the file. A unit test fails if a file
is missing or a listed file no longer exists. Sprint 6's hover-documentation plan is replaced by a code-map review.
**Considered:** JSDoc on every function; one-line comments above functions; `.d.ts` files beside each module;
documented barrel `index.ts` files per area (the old Sprint 6 plan).
**Why:** the user finds comment blocks noisy and wants code that reads like theirs. `.d.ts` files are ignored when a
`.ts` file of the same name exists, and barrel files break the one-default-export rule. A single map is easy to read
before an interview, and the test keeps it from going stale.

## 36. Playhead, selection and playback settings from hands-on use
**Chose:** the audio-only stage uses the timeline's downward-triangle playhead (no round knob). An empty click on the
track clears the selection; ruler clicks and scrubs keep it. While playing zoomed in, the timeline follows the
playhead: Scroll at ¾ by default, Fixed playhead or Off in a new Playback settings group. Audio plays only while the
user drags the playhead (Scrub audio, on by default); the FCP-style hover playhead is visual only and off by
default. A Snapping toggle (on) snaps drags to region edges. Skip silences is a visible transport toggle, off by
default. Detection has one header toggle at every size: a collapsible column on large screens, a drawer over the viewer below
them, so the viewer keeps its size and the timeline is never covered.
**Considered:** a draggable knob on the stage; audio on hover (FCP skimming); a slim sliders-only phone sheet; keeping
the bottom bar (it looked like a drawer but wasn't one); Video / Detection tabs on phones (looked poor, and the
layout rearranged itself as the window narrowed).
**Why:** each came from using the app: a knob that looks draggable but isn't invites clicks, hover audio gets noisy,
and the point of the sliders is seeing the silences change.

## 37. The window is the app: no page scroll
**Chose:** the shell is exactly the window's height (`h-dvh`, overflow hidden) at every size. The timeline keeps its
height, the viewer takes what's left and letterboxes its picture, and panels scroll inside themselves.
**Considered:** a minimum height with page scroll (the old behavior, which let a tall Detection panel push the
timeline below the fold); a fixed 16:9 viewer below 1024 px (it squeezed the timeline off screen on short windows).
**Why:** an editor should behave like a desktop app, with every control in view. One rule for every size also keeps
the layout from changing shape as the window narrows.

## 38. After a cut, the timeline runs on sequence time
**Chose:** a cut keeps the silence regions underneath and adds `cuts` (kept file ranges) to the undo snapshot. One
mapping (`buildSequence`, `sequenceToSource`, `sourceToSequence`, whole frames only) turns them into sequence time for
the ruler, waveform, playhead, timecode and clip edges. Playback keeps the media element as the clock: with ripple it
seeks over removed material; with gaps it plays straight through and mutes outside the clips.
**Considered:** rewriting regions into a new document on cut (undo would lose the original silences); holding still on
a timer in gaps (the spec's first idea; a timer drifts from the media clock).
**Why:** one mapping means one place for off-by-one bugs, pinned by tests at every clip boundary, and muting keeps
gaps exact for free because gaps mode is file time.

## 39. Tiny components over class-string modules; commit as you go
**Chose:** a constant stays in the module that uses it. It gets its own module only when several modules share real
data or configuration; shared markup or styling becomes a tiny component (`PlayheadMarker.tsx`). Commits go back to
small, one-concern commits, each shown and approved before the next, instead of one review per day.
**Considered:** keeping "constants get their own module" (it produced `playheadMarkerClassName.ts`, a file holding one
string); a Tailwind `@utility`; one big review per day to save usage.
**Why:** a file per string is bloat, and a component is the natural unit of shared UI. A whole day in one diff (68
files) was too much to review well; small commits are easier to read and to trust.

## 40. Split big components by job
**Chose:** `TimelineTrack.tsx` (432 lines, 22 functions) is split like `lib/`: hooks for selection, actions, trim
drafts, ruler scrubbing and snapping; small components for the toolbar, its controls, the selection bar and the
overlay layer; pure helpers in `lib/`. The track now only wires them together. The rule in `CLAUDE.md` applies to any
component that starts collecting jobs.
**Considered:** leaving it (lint caps only `.ts` files, so components could grow unchecked); a line limit for `.tsx`.
**Why:** one job per file is easier to read, review and test, and matches how `lib/` already reads. A hard line limit
would split by count rather than meaning.

## 41. No shared clock or canvas memoization (measured)
**Chose:** leave the timeline canvas and the playback time readers as they are.
**Considered:** one shared animation-frame clock instead of each time display running its own; explicit memoized
inputs for the canvas.
**Why:** measured in the browser, selecting a silence repaints the canvas zero times and a second of playback twice:
the React Compiler already skips unchanged children. A shared clock would still re-render every component that shows
the time each frame, so it would only save three cheap frame callbacks. Revisit with a profile if playback stutters.

## 42. Comments state a why, never a what
**Chose:** comments only record what the code can't say: browser and ffmpeg quirks, floating-point traps, the
platform type bridges and decided trade-offs (why undo never re-detects, why a file is opened before answering).
Ninety-three comments that restated a name were removed (314 comment lines to 149). The code map explains each file.
**Considered:** removing every comment; keeping a comment above every function.
**Why:** a "what" comment repeats the name and drifts from the code; a "why" comment stops someone "simplifying"
code that looks wrong but isn't, such as the frame-middle seek or the 1e-6 nudge.

## 43. Waveform bars on a source grid; playhead on whole pixels

**Chose:** timeline bars numbered from the file's start (bar *n* always shows the same audio at a zoom), each clip's
offset rounded to a device pixel once, the canvas painted in the same frame as the scroll, and the playhead placed at
the same whole pixel the follow scroll uses.
**Considered:** binning from the view's left edge (the old way); drawing the waveform inside the scrolled content.
**Why:** binning from the view's edge changed every bar on each scroll or trim, so the waveform boiled; a fractional
playhead against a rounded scroll position wobbled by a pixel in Fixed mode. A canvas inside the scroll content would
need to be as wide as the zoomed file.

## 44. Reverse video through WebCodecs now, stepping as the fallback

**Chose:** WebCodecs decodes a run of frames forward and shows it backward on a canvas, fed by an ffprobe packet
index and byte ranges of the original file; stepping the media element is the fallback when WebCodecs, the codec or
the index isn't available. The user asked for WebCodecs now rather than later.
**Considered:** stepping only, WebCodecs later (the first draft); mp4box.js to demux in the browser.
**Why:** stepping long-GOP video backward is choppy; the ffprobe index needs no dependency and covers MKV and WebM,
which mp4box.js doesn't.

## 45. Scrub audio as raw 48 kHz stereo, decoded on first use

**Chose:** `scrub.pcm`, raw 16-bit 48 kHz stereo with no header, decoded by the first request to
`/api/media/:id/scrub` and cached next to the upload.
**Considered:** a WAV (the spec's first draft); keeping the file's own channel count; decoding at upload; ffmpeg
`-ss` per chunk.
**Why:** with no header, sample *n* is always at byte *n* × 4; fixed stereo means the browser needs no channel count;
decoding at upload would slow every upload for a feature not every session uses; `-ss` seeks to packets, not samples.

## 46. Uploads can be canceled; canceled is its own result

**Chose:** `uploadMedia` takes an optional `AbortSignal`; its result is `stored`, `failed` or `canceled`, and every
way the request ends (load, error, abort) settles it. Cancel in the drop zone, opening another file or closing stops
the running upload, and only the newest upload may set the state. No timeout.
**Considered:** `onloadend` as a catch-all; keeping `ok` with an extra `isCanceled` shape; an upload timeout.
**Why:** one handler per ending maps each outcome directly; a status field lets the UI tell canceling from failing
without comparing messages; a big upload to this computer is slow, not stuck. The server already removes a
half-written upload when the request is aborted.

## 47. The tape worklet is bundled by a rolldown build step

**Chose:** `scripts/buildWorklet.ts` bundles `workers/tape.worklet.ts`, with the tested `lib/tape` code it imports,
into `public/worklets/tape.js` using rolldown (already installed for vitest, now a direct dev dependency). It runs
before `dev` and `build`; the output isn't committed. The processor is the one class in the app, behind a disabled
lint line, because `registerProcessor` only takes a class.
**Considered:** TypeScript's transpiler (can't bundle, so `lib/tape` would be copied, untested); no worklet, with
reversed buffers on `AudioBufferSourceNode` (scrubbing and an exact position get fiddly); a blob URL (blocked by
`script-src 'self'`, which stays).
**Why:** Turbopack compiles `new Worker(new URL(…))` but not `audioWorklet.addModule`, so the worklet needs its own
build; rolldown keeps one tested source for the tape's math.

## 48. The tape clock reaches time displays through a context

**Chose:** one tape clock per open file, an external store (`createTapeClock`) that `useCurrentTime` reads with
`useSyncExternalStore` through `TapeClockContext`, the app's first context. While the tape plays it is the time;
otherwise the media element is. It anchors on the worklet's position reports and extrapolates with
`performance.now()`, showing frame middles.
**Considered:** passing the clock as a prop to the four time displays and the layers between; seeking the element
along with the tape (each seek decodes a frame, and lags).
**Why:** a context reaches every display without threading a prop through layouts that don't use it, and the
display only needs frame accuracy, which a few milliseconds of message jitter can't affect.

## 49. Scrub audio follows the pointer's position on a second tape

**Chose:** dragging plays audio on a second tape whose rate is set every animation frame to reach the pointer in
about 50 ms (`followPointerRate`), within ±4×. The playhead and picture follow the pointer itself; the scrub tape
has its own clock that nothing displays.
**Considered:** the spec's first draft, a rate from the pointer's speed between events; driving the playhead from the
tape clock, as J does.
**Why:** a rate from speed alone drifts from the pointer between events, while chasing the position can't drift and
still plays fast drags fast and stops with the hand; the playhead driven by the tape would lag the hand.

## 50. WebCodecs takes over the picture only once it has drawn

**Chose:** stepping the element keeps going until the WebCodecs path draws its first picture, and a run that hasn't
decoded within 5 s closes its decoder and falls back to stepping.
**Considered:** switching to WebCodecs as soon as the index says the codec is supported.
**Why:** Chromium reports H.264 4:4:4 as supported, then its decoder neither outputs nor fails; the picture froze.

## 51. Scrubbing and shuttle speeds match DaVinci Resolve

**Chose:** dragging plays ~200 ms snippets at normal speed and pitch from the playhead, back to back while the pointer
moves, reversed when dragging backward, silent when it pauses, with a 5 ms fade out and in at each join. J and L
step through 1×, 1.25×, 1.5×, 2×, 3×, 4× instead of doubling. This replaces decision #49.
**Considered:** the pointer-chasing tape of #49; one 40 ms frame per step (Kdenlive's way); keeping the doubling.
**Why:** the user found tape-style scrubbing unintelligible ("everything sounds like a chipmunk") and asked to match
Resolve. A screen recording of Resolve scrubbing speech showed normal-pitch snippets of about 150–250 ms however fast
the playhead moved, gaps when the hand paused, and (from the user's own testing) reversed snippets on backward drags.
In Resolve the audio only turns chipmunk-like around the fourth J press, so the steps below 2× are small.

## 52. The shortcut editor confirms inline, without toasts

**Chose:** "Reset all" asks to confirm in an inline alert, and a corrupt shortcut store quietly falls back to the
defaults. Recording is skipped on touch-only devices (read-only list with a note).
**Considered:** the spec's undo-able "Shortcuts reset" toast and a toast for a corrupt store.
**Why:** the app has no toast system yet; adding one for two messages isn't worth it now, and an inline confirmation
prevents the mistake an undo would fix. Worth revisiting if more features want toasts.

**Proxies are made automatically.** When the browser can't play an uploaded file, the app makes the H.264/AAC
playback copy straight away instead of asking first. Considered: the "Create a proxy?" dialog in the spec. Why: a
prompt adds friction, and a black viewer (what a ProRes test showed when the browser loads the file but can't draw
it) looks broken. Also: H.264 over H.265 (Firefox and some Chrome builds can't play it) and WebM/VP9 (slower to
encode). Detection now also treats "loaded but no picture" as unplayable, since the browser raises no error then.

**Playability is asked, then watched.** Before playback the stage asks `MediaCapabilities.decodingInfo` about the
exact codec string built from the probe (profile, level, bit depth, ProRes fourcc), falling back to `canPlayType`;
during playback an error, or a load with `videoWidth` 0, overrules a "yes". Considered: `canPlayType` alone (too
coarse: it answers "maybe" for most codec strings) and waiting for the element alone (Chrome raises no error for
ProRes, and we'd only know after loading). Why: the probe answer is instant and precise, and the element check catches
browsers that claim a codec they can't draw (Chromium's H.264 4:4:4).

**The playback copy proves it's frame-exact.** ffmpeg keeps every frame (`-fps_mode passthrough`), and after the
encode the copy's packets are counted against the original's; a mismatch throws the copy away. Encoders: VideoToolbox
on macOS or NVENC elsewhere, falling back to libx264, since a missing encoder fails within a second. Considered: VAAPI
and Quick Sync (each needs device setup and upload filters that differ per machine) and listing `ffmpeg -encoders`
first (NVENC is listed even without an NVIDIA card). Why: a cheap check beats trusting the encoder, and two hardware
paths cover most editing machines without per-device setup.

**Playback copies run in an in-process queue, polled for progress.** One queue on `globalThis` runs copies one at a
time; the stage polls a status route. Considered: server-sent events (one more long-lived stream per upload, and the
status must survive a page reload anyway) and a job file on disk (more moving parts for a single-user app). Why: polling
twice a second is trivial on localhost, and a finished copy is just `playback.mp4` on disk, so a restart loses only a
copy in progress. `globalThis` because Next can load a module more than once (per route bundle, and on dev reloads).

**The copy swaps in on the element, not through React.** When the copy is ready, `useCopySource` sets the video's
`src` directly after reading its time and play state, and puts them back once the copy loads. Considered: changing the
`src` prop. Why: the browser resets the element to 0 the moment `src` changes, before any effect can read the time,
so playback that continued on the original's audio would jump back to the start.

**Camera raw is caught by extension, in the browser.** `.braw` and `.r3d` get the way-forward message before the
upload starts, and the file picker lists them. Considered: uploading and waiting for ffprobe to fail (the server's
generic "isn't a file this app can read"). Why: raw clips are often tens of gigabytes, and ffmpeg can't read them in
any case, so the extension alone is a safe test; the server still turns them away if they arrive another way.

**Export format hints say what a format is for, not where it works.** MP4 stays H.264/AAC ("plays almost anywhere"),
and QuickTime ProRes 422/PCM is the editing format ("opens in every major editor"). Considered: a hint for DaVinci
Resolve on Linux, which can't decode AAC (and, in the free version, H.264), and PCM inside MP4 (non-standard; many apps
refuse it). Why: the Linux note fits too few people for the menu's copy, and ProRes/PCM already opens in Resolve on
every platform and edition, so editors have a format that works without being told about codecs.

**Media exports cut with segment filters, frame- and sample-exact.** The graph splits video with `segment` (frames)
and audio with `asegment` (each frame's first sample), drops the removed pieces, restarts each kept piece at 0 and
joins video and audio with separate `concat`s; MP4 and QuickTime get a movie timescale both rates divide into.
Considered: `split` + `trim` per clip (holds decoded frames in memory until later clips; an hour of 4K would not
fit), one input per clip with `-ss` (hundreds of inputs and threads on a long interview) and `select`/`aselect`
(audio is selected by whole frames of ~1,024 samples, not by sample). Why: pieces arrive in order so memory stays
flat, and a test pins 93 frames and 148,949 samples at 29.97 fps across every format. QuickTime and WAV use 24-bit
PCM so a 24-bit source loses nothing; Same as source maps DNxHD to DNxHR HQ, since DNxHD's bitrates are tied to
frame sizes.

**Copies and exports share one job queue.** The copy queue became `createJobQueue`, where each job brings its own run
function, keyed `copy:<upload>` or by export. Considered: a second queue for exports. Why: both are full ffmpeg
encodes, so running them together would only slow both; an export started during a copy waits its turn.

**MIT license.** The repo is public as a portfolio piece, under MIT, with a README note crediting the tools and editors
that inspired the workflow. Considered: Apache 2.0 (adds a patent grant, more than a portfolio needs) and GPL (asks
anyone reusing the code to share theirs, which can put off readers and employers). Why: MIT is the most common and
best understood license on GitHub, and the note makes clear nothing was copied and no one endorses the project.

**LAN mode for testing on a phone.** `pnpm dev:lan` binds to the network address with a per-run token, delivered by
a printed link and kept in an HttpOnly, SameSite=Strict cookie that the guard checks. Considered: binding `0.0.0.0`
(opens every interface, VPN and Docker included) and a tunnel service (sends the app through a third party). Why:
the phone test needs only the local network, and the token keeps everyone else on it out.

**Taller lanes instead of a resizable timeline.** Every waveform lane gets at least 64 px (two for stereo), and the
viewer takes the rest of the window. Considered: dragging the timeline's top edge, and letting the timeline fill the
space under the viewer on phones (the transport's text changes would then nudge the track on selection). Why: on an
iPhone the lanes were a squiggly line; a fixed minimum fixes that everywhere with no new control.

**Export progress streams, and a dropped stream cancels.** The page follows an export over one long request of JSON
lines; when it drops, the server cancels the job. Considered: polling a status route like the playback copy, with a
time-out for abandoned jobs. Why: PLAN §6 says closing the tab stops ffmpeg, and Chrome slows timers in background
tabs to about once a minute, so polling can't tell a closed tab from a hidden one. Checked on a real server: dropping
the stream at 24% left the job canceled, no ffmpeg running and no partial file.

**Leave gaps in a media export mutes, it doesn't cut.** With gaps, the export keeps every frame at the original
length and silences the audio inside removed parts, split at exact sample edges. Reverses the earlier "media files are
always rippled" rule. Considered: always rippling (the user's gapped exports came out cut) and `volume`'s time switch
(acts on whole audio frames of about 1,024 samples, so the silence would start early or late). Why: a gapped file
stays in sync with other cameras and audio, and its silences land on the exact samples detection marked.

**J/L step in quarters up to 2×.** Each press goes 1, 1.25, 1.5, 1.75, 2, then 3 and 4×. Considered: stopping at 2×.
Why: speech still turned chipmunk-like too soon with the 1.5 → 2× jump; quarter steps keep it clear for longer, and 3×
and 4× stay for skimming long files. Replaces the 1.25 / 1.5 / 2 / 3 / 4× ladder above.

**Shuttle speeds keep the pitch; tape-style pitch is a setting.** Faster J/L play at normal pitch, like a video
player: forward through the browser's `preservesPitch`, reverse through overlap-added grains in the tape worklet.
Tape-style pitch (Settings, off by default) brings back the raised, NLE-like sound. Considered: keeping tape pitch as
the default (most NLEs do) and a library time-stretcher (a dependency for what about 30 lines do well for speech).
Why: most people expect a video player's speed-up; chipmunk voices read as broken.

**Editor exports are written in the page, one shared description.** `toNleTimeline` turns the sequence into frames
and timecode once, and each editor's writer is a pure function of it, saved with a Blob download. The EDL uses the
file's base name as the reel (CMX3600's 8 characters of A–Z, 0–9 and _), `AA/V` for video with stereo (`B` with one
channel, `AA`/`A` for audio only), and `* FROM CLIP NAME` and `* SOURCE FILE` comments so editors can find the
media. Considered: a server route per format (the server adds nothing: no ffmpeg, no file) and the reel `AX`. Why:
fewer moving parts, and Avid matches media by reel. The browser can't know the original's folder, so editors relink
once by name. *Revised:* the XML, FCPXML and OTIO paths are relative (the bare file name), so a timeline saved
beside the original links on import; `file:///name` pointed at the root of the disk.

**FCPXML is one writer at two versions.** Resolve gets FCPXML 1.9 and Final Cut Pro a newer version from the same
writer: one asset for the file (with a `media-rep` holding the file's relative path) and a spine of `asset-clip`s, with
`<gap>`s where Leave gaps keeps space, since a spine has no holes. Times are exact fractions (frames × the frame
duration). Considered: separate writers per app. Why: the two apps differ only in the version they read; the exact
versions are confirmed by importing into each app.

**Audio files go to editors at 29.97 drop-frame.** An audio-only edit counts hundredths of a second, which no editor
uses as a frame rate; the editor timeline is 29.97 drop-frame, with each kept clip rounded outward to whole frames.
Considered: 100 fps (what the edit uses; editors reject or mangle it), 23.976, 25, 30 and 60. Why: 29.97 is the most
common rate for video work, drop-frame keeps the timecode on the clock, and rounding outward never clips a word. A
rate choice could follow if people ask.

**Audio files show a DAW-style clock.** An audio-only file's time reads `0:00:12.34` (hours:minutes:seconds and
hundredths after a dot) everywhere a timecode appears, through one formatter. Considered: frame-style
`00:00:12:34` (looks like video timecode but counts hundredths) and milliseconds (suggest a precision the hundredths
edit grid doesn't have). Why: Pro Tools' Min:Secs and Logic's Time read this way, and the dot says these aren't frames.

**Audio files choose their editor frame rate; Broadcast Wave sets the start.** "Export to editor" offers a Frame rate
submenu for audio files only (29.97 DF by default, remembered per browser), and a Broadcast Wave time reference
becomes the timeline's start. Considered: a fixed 29.97 DF (wrong for 25 fps and 23.976 projects), a rate dialog
after choosing an editor (an extra step every time) and offering the choice for video too (a different rate would
make the editor conform the clip, breaking frame-exact cuts). Why: the rate should match the project, recorder audio
should line up with the camera footage it was recorded with, and a remembered choice costs nothing after the first.

**Editor rates for audio files: 23.976, 24, 25, 29.97, 30, 50, 60; 29.97 by default.** Drop-frame and 59.94 are gone
from the list. Why: a simpler list of the common project rates; this replaces the 29.97 drop-frame default above.

**Three text levels, and one shape for menu rows.** Titles 16 px semibold; section headings in menus and lists 12 px
semibold, uppercase and muted; rows 14 px regular. Every menu row is 32 px (44 px on touch) with the same inset and
radius, and toolbar controls sit 8 px apart, like the Detection panel's. Considered: headings at 12 px medium in the text color (what we had) and 14 px semibold headings. Why: the
old headings read like items, and uneven row shapes let hover backgrounds touch; the user asked for a clear hierarchy.

**Transport rethink: no frame-step buttons; speed, volume and one mute.** Agreed from a mockup at three widths. The ‹ ›
frame-step buttons go (←/→ step frames); a `1×` speed menu (0.5×–2×, pitch kept), a volume slider (a popover on
touch, hidden on iPhone) and a mute icon on the track header, filled green like every pressed toggle. Considered: an
`M` text button (unclear to anyone new to editors and DAWs), mute on both the transport and the track (two identical
speaker buttons), and red or amber for mute (red already means "silence to remove"; amber left for a later talk).
Mute isn't remembered across reloads; volume and speed are.

**Exports remove the silences even without Cut.** An export made before pressing Cut applies the regions marked
remove (cut out, or muted with Leave gaps); after a Cut it exports the cut sequence as it is. Considered: exporting
the timeline as shown (the whole file until Cut is pressed) and a prompt asking to cut first. Why: playback already
skips the silences, so a file coming back unchanged looks like the app failed; a prompt is one more step for the
same answer.

**Deleting a clip joins it to the silences beside it.** Silence, deleted clip and silence become one region marked
remove; a neighbor marked keep stays separate. Considered: three touching regions (what we had) and a rule that
merges any touching removals after every edit. Why: one long silence is what the person meant, it's easier to trim
and select, and trimming an edge into a neighbor already merges; the general rule waits until a case needs it.

**Silero VAD moves to Phase 2.** The opt-in AI speech detection (DECISIONS #3 still holds for how) is now a backlog
item. Why: it adds a runtime, settings and exact-timing tests, about a day, for an opt-in feature; the dB detection
already does the core job, and the sprint's remaining polish matters more.

**Export becomes a split button after the first export.** The main part repeats the last export by name (`Export
MP4`), the arrow opens the full menu; the choice is remembered per browser, and phones keep one icon button.
Considered: a plain menu that only highlights the last choice, and a separate Repeat button. Why: exporting the same
format again after more edits is the common case, one click; the fixed width keeps the header still.

**Export is disabled when nothing would be left.** If every part of the file is marked as silence, the Export
button is disabled. Considered: disabling only the menu's items with a note at the top, and letting an export run
and answer with a message. Why: the Detection panel already says nothing would be left; a disabled button can't
hand back a misleading file, which is what happened before (the whole file, unchanged, named `-cut`). Later
extended to no silence marked remove before a cut, which would also hand back the file unchanged.

**axe checks accessibility in the e2e suite.** `@axe-core/playwright` (dev only, pinned) audits the main screens in
light and dark and on a phone; an open menu or dialog is audited on its own, because Radix hides the page behind it
from screen readers on purpose. Considered: a manual checklist only, and Lighthouse. Why: axe runs in the tests we
already have, fails on regressions, and checks contrast in both themes.

**A bound key always wins over the focused control.** Space plays and pauses even when a button has focus, and
Enter or Tab, once bound, run their action instead of pressing a button or moving focus. Tab and Shift+Tab are no
longer reserved, and the editor accepts them without a warning. Unbound keys keep their browser behavior; text
fields, sliders and open menus or dialogs keep their own keys. Considered: the browser default (the focused control
first), keeping Tab reserved for focus navigation, and a warning when Tab is bound. Why: editors like Resolve work
this way, pressing Space to stop playback must never repeat the last click, and the keymap is the user's choice.
Sliders keep their arrows because the defaults bind the arrows and Volume has no number box.

**LAN mode serves HTTPS, with mkcert installed like ffmpeg.** `pnpm dev:lan` asks the user's mkcert for a
certificate for the network address and passes it to Next's dev server; the phone trusts mkcert's root once. The
sign-in cookie is now Secure and the guard expects an `https://` origin. Considered: Next's built-in
`--experimental-https`, which downloads mkcert and runs `mkcert -install` (tried: on Linux it can't show the password
prompt and silently falls back to plain HTTP), and staying on plain HTTP. Why: iPhone Safari runs AudioWorklet
(scrub and reverse audio) only on a secure page, making a certificate needs no password, and a README install line
is clearer than a download at run time.

**One shared audio context, unlocked on the first tap.** The tapes share a page-wide `AudioContext`, resumed by the
first `touchend`, click or key anywhere, with a one-sample silent sound and Safari's Audio Session set to playback.
Considered: unlocking each tape's own context (each is made lazily, after a gesture iOS doesn't accept) and resuming
on `pointerdown` (iOS ignores it). Why: scrub audio was silent on an iPhone. Sharing exposed worklet state kept
outside the processor, mixing the scrub and reverse tapes; each processor now owns its state.

**A touch overlay for filming touch bugs.** `pnpm dev:lan --touch-debug` sets `NEXT_PUBLIC_TOUCH_DEBUG`, and the page
then draws a circle under each finger with a log of pointer and touch events and the timeline's zoom. Considered:
remote Safari debugging (needs a Mac) and a throwaway overlay each time. Why: pinch-to-zoom was fixed from one
screen recording with it (the zoom halved whenever the second finger landed), and the next touch bug can be filmed
the same way. Off unless asked for, and never in a build.

**Settings is a bottom sheet on phones.** Below 640 px the gear opens a sheet from the bottom (Radix Dialog) with the
menu's choices as 44 px rows, and Theme opens its list in place with a way back. Considered: keeping the dropdown and
expanding Theme inside it. Why: the dropdown's Theme submenu opened beside the menu and ran off a phone's screen; the
spec already called for a sheet, and a sheet gives thumb-sized rows. Tablets and desktops keep the dropdown.

**Phone sheets drag down to close, and Export is one too.** Both phone sheets (Settings, Export) share one
`BottomSheet` whose grab bar follows the finger: past a third of the sheet, or with a quick flick, it slides away;
otherwise it springs back. On a phone, Export lists the video and audio formats and opens the editors on an inner
page. Considered: a full-height Export sheet with everything on one page (the spec's first plan), and Radix's
Dialog without drag. Why: iPhone users expect to swipe a sheet away, and the full Export menu is too long for one
phone screen.

**Editor exports write the standard frame rate.** A video stored at a rate a hair off a standard one (some encoders
write 29.97 as 2997/100) goes to editors as that standard (30000/1001), within the 0.001 fps that already marks a
rate as NTSC for drop-frame. Frame counts, positions and the app's own playback and media exports keep the exact
rate. Considered: writing the file's rate as it is. Why: editors know only the standard rates. Final Cut rejects
other frame durations, and Premiere's XML would call 2997/100 true 30 and slip cuts by up to 3 frames over 90
seconds, while the two rates differ by 0.3 ms over the same clip.

**Final Cut gets a named project format.** Final Cut accepts only its standard formats for a project, so its FCPXML
names the format (`FFVideoFormat1080p2997`); a file of another size keeps its own format and the project gets a
named 1080p one, which Final Cut scales the file into. Considered: the file's own unnamed format for both apps (Final
Cut said "Encountered an unexpected value" on a 640x360 sequence), or named formats for Resolve too. Why: Resolve
already imports the plain formats correctly, so only Final Cut changes.

**CI runs the pre-push checks on GitHub Actions.** One `verify` job on Ubuntu 24.04 runs `pnpm verify` and fails on
any build warning, exactly as the pre-push hook does, for every push to `main` and every pull request; a newer push
cancels a running check on the same branch. Actions are pinned to exact versions. Considered: separate jobs for lint,
unit and e2e. Why: one job matches the local hook, and the whole run is a few minutes.

**The backlog moves to GitHub issues; `main` stays unprotected.** Each backlog idea, open security item and Sprint 4
leftover is a labeled issue with its full write-up, and `/backlog` files new ones; `ROADMAP.md` keeps a short index.
Branch protection needs GitHub Pro on a private repository, so instead pull requests merge only with CI green.
Considered: keeping the backlog in `ROADMAP.md`, making the repository public, paying for Pro. Why: issues link to
the pull requests that close them, and for a one-person repository the hooks and CI already enforce the checks.

**Day branches merge through pull requests.** `/day` pushes the branch and opens its pull request, which closes the
issues it finishes; the user merges it on GitHub with a merge commit (the same history as `--no-ff`) once CI is
green, and Claude never merges. Considered: keeping local `--no-ff` merges after approval. Why: CI checks every
change on a clean machine (it caught a playback copy bug that only shows without an NVIDIA GPU), and the pull request
keeps the review, the checks and the issues together.
