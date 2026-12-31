# Decision log

What we chose, what we considered, and why. Newest last. Add an entry for any decision that changes the product,
the architecture, the tooling or the code rules. A reversed decision gets a new entry, and the old one is marked
**Superseded by #N**; nothing is deleted.

## 1. Local Next.js server on 127.0.0.1
**Chose:** Next.js running locally, bound to 127.0.0.1, with no auth or database. **Considered:** a static browser
app; Electron or Tauri. **Why:** a local server runs native ffmpeg and streams big files, the UI stays a web app,
and localhost needs no auth.

## 2. Native ffmpeg, not ffmpeg.wasm
**Chose:** spawn the system's `ffmpeg`/`ffprobe` with an args array, never a shell. **Considered:** ffmpeg.wasm.
**Why:** far faster, handles multi-GB files and ProRes, and has no ~30 MB download. The cost is an install.

## 3. Silero VAD for opt-in AI detection
**Chose:** Silero VAD (~2 MB ONNX), run locally only when ticked. **Considered:** Whisper via transformers.js.
**Why:** VAD answers "is this speech?" and is small and fast; Whisper is heavy and invents words in silence.
Moved to Phase 2 by #80 (issue #7).

## 4. Avid via EDL now, AAF later
**Superseded by #144 and issue #2** (AAF written in TypeScript, for Pro Tools and Avid). **Chose:** CMX3600 EDL in v1,
AAF later via pyaaf2. **Why:** Avid imports EDL today, and no maintained JS AAF writer exists.

## 5. Design A, classic NLE layout
**Chose:** settings sidebar, video above, full-width timeline; neutral gray dark mode with a green accent.
**Considered:** a single focused column; an inspector with a region list. **Why:** it matches the NLEs (non-linear
editors, such as Premiere Pro and DaVinci Resolve) the user works in daily.

## 6. Themes are token sets only
**Chose:** 10 themes, each a light and dark set of CSS variables, plus a separate Appearance setting.
**Considered:** light/dark only; per-component theme logic. **Why:** components never branch on theme, so a theme
is just data. A contrast test guards every set.

## 7. Core logic written from scratch
**Chose:** our own detection, timeline, undo and exporters. **Considered:** wavesurfer.js; silence-detection
libraries. **Why:** the user wants to understand the app, detection is ~85 lines, and wavesurfer's mutable regions
would fight one immutable document.

## 8. Libraries only for big or risky problems
**Chose:** ffmpeg, Radix (accessible primitives), zod (external data), and onnxruntime when VAD lands.
**Considered:** more convenience libraries. **Why:** each solves something large or security-sensitive; the rest
stays small and readable.

## 9. Times are integer frames
**Chose:** regions and cuts in whole frames; frame rates as exact fractions (24000/1001). **Considered:** float
seconds. **Why:** floats drift over long timelines, and NLE exports need frame-exact edits.

## 10. Drop-frame shown the way NLEs show it
**Chose:** `HH:MM:SS;FF`, frames 00–59 at 59.94, checked against every frame of a 24-hour day. **Considered:** ST
12-1's frame pairs at 50/60 fps. **Why:** Premiere, Resolve and Avid all show 00–59.

## 11. One immutable document with snapshot undo
**Chose:** React state changed by pure reducers, with a capped snapshot stack; view state stays out of history.
**Considered:** Zustand or Redux; command objects with inverses. **Why:** no library, no inverse logic to get wrong,
and structural sharing keeps snapshots cheap.

## 12. Localhost guard as a route wrapper
**Chose:** every API route wraps its handler in `withLocalGuard` (Host, Origin, Sec-Fetch-Site), and a test fails
if one doesn't. **Considered:** one `proxy.ts`. **Why:** Next 16's proxy buffers bodies up to 10 MB in memory,
which breaks video uploads.

## 13. Uploads stream to private UUID folders
**Partly superseded by #24** (where the folder lives). **Chose:** the raw body streams to `<uuid>/source`
(0700/0600, write-once), 64 GiB limit, then ffprobe decides. **Considered:** multipart; buffering. **Why:** flat
memory for huge files, and a UUID folder rules out path traversal.

## 14. Startup sweep of uploads older than 24 hours
**Chose:** delete only UUID-named media folders untouched for 24 hours. **Considered:** wiping everything at
startup. **Why:** a restart mid-session must not delete the file being edited.

## 15. Code style enforced by lint
**Partly superseded by #29** (trailing commas, short objects on one line). **Chose:** arrow functions, declare then
export, one-line `if`s, written-out names, 80 columns. **Considered:** Prettier; style left to review. **Why:** it's
how the user writes code, and lint keeps reviews about behavior.

## 16. Functions do one job
**Chose:** coordinators read as named steps with early returns (`storeUpload`); logic capped at 20 lines, 8
statements, complexity 8. **Considered:** no limits. **Why:** short named steps are easier to read, test and
review.

## 17. Pragmatic functional style
**Chose:** prefer `map`/`filter`, allow `for...of` and local mutation, never mutate arguments or shared data, no
module-level `let`. **Considered:** no loops or mutation at all. **Why:** some logic reads better as a loop, and
the strict lint rule couldn't tell local data from shared.

## 18. Hover docs in entry files
**Superseded by #35.** **Chose:** an `index.ts` per area re-exporting documented functions. **Why:** VS Code
reads hovers from the declaration, so a parallel `.d.ts` would be ignored.

## 19. Small commits on day branches
**Partly superseded by #39 and #96** (commit as you go; merge through pull requests). **Chose:** one concern per
commit, a branch per day, real timestamps. **Considered:** one commit per milestone. **Why:** each commit is easy
to review.

## 20. Exact dependency versions
**Chose:** `saveExact` in `pnpm-workspace.yaml`; every version pinned. **Considered:** caret ranges; `.npmrc`.
**Why:** reproducible installs, and pnpm 12 ignores the `.npmrc` setting.

## 21. Test media generated, not committed
**Chose:** `scripts/makeFixtures.ts` builds tone/silence files from timing data before the e2e run.
**Considered:** committed samples. **Why:** no binaries in git, and the same data tells tests where the silences
are.

## 22. Git hooks without a hook manager
**Chose:** shell scripts in `.githooks/` via `core.hooksPath`: pre-commit runs fast checks, pre-push the full
verify and fails on build warnings. **Considered:** husky or lefthook. **Why:** no dependency, and hooks guard
every commit, not just Claude's.

## 23. Worker logic as a pure function
**Chose:** `handleAnalysisRequest(state, request)` returns state, reply and transfers; the worker only wires
messages. Waveforms are a min/max pyramid from 10 ms. **Considered:** logic in the message handler. **Why:** tested
without a browser, and drawing cost stays flat at any zoom.

## 24. Per-user, checked media folder
**Chose:** uploads live in `<tmp>/remove-silence-<uid>` (or `MEDIA_ROOT`), created private, tightened if readable,
refused if a symlink or someone else's. **Considered:** a shared `<tmp>/remove-silence`. **Why:** another account
could pre-create a shared folder (Sprint 2 security review).

## 25. GitHub once the app works
**Partly superseded by #95** (no branch protection). **Chose:** after Sprint 4, push to GitHub and merge through
pull requests with CI. **Considered:** staying local; GitHub from day one. **Why:** a real team's workflow, without
the early churn in history.

## 26. A fixed CSP instead of nonces
**Chose:** headers from `next.config.ts`: a self-only CSP with `frame-ancestors 'none'`, `nosniff`, `no-referrer`
and a tight `Permissions-Policy`. **Considered:** per-request nonces. **Why:** nonces force dynamic rendering, and
the real risk found was clickjacking, which `frame-ancestors` closes.

## 27. Hand-written menus on Radix
**Chose:** `@radix-ui/react-dropdown-menu` with hand-written wrappers; theme state lives on `<html>`, applied by an
inline script before paint. **Considered:** the shadcn CLI; the all-in-one `radix-ui` package. **Why:** one small
dependency for the hard part, and the DOM as one source means no hydration mismatch.

## 28. Section error boundaries with `catchError`
**Chose:** Next's `catchError` wraps each editor section, with Try again. **Considered:** a class error boundary
(classes are banned); `react-error-boundary`. **Why:** a plain function that ships with Next and keeps state
outside the failed section.

## 29. Conventions follow the user's React style
**Chose:** `FC` components; one default export per file named after it; camelCase constants; short objects on one
line; trailing commas; few ternaries; size caps on logic only. **Considered:** the stricter Sprint 1–3 rules.
**Why:** the user reviews every file and wants it to read like their own projects.

## 30. Playback timecode follows the file
**Partly superseded by #73** (audio shows a DAW-style clock). **Chose:** the video's own rate and embedded start
timecode, read every animation frame. **Considered:** always `00:00:00:00`; `timeupdate`. **Why:** editors compare
against their NLE, and `timeupdate` fires only ~4 times a second.

## 31. Real reverse playback through Web Audio
**Chose:** reverse shuttle and scrubbing play reversed audio from an `AudioWorklet` reading decoded samples
(`docs/REVERSE_PLAYBACK.md`). **Considered:** negative `playbackRate` (Safari only); forward snippets per stop.
**Why:** reverse should sound like a record spun backward, in every browser.

## 32. A silence stepper beside the transport
**Partly superseded by #77** (no frame-step buttons). **Chose:** a `‹ Silence 2 of 3 ›` pill, shown once silences
exist. **Considered:** prev/next buttons in the transport. **Why:** the word and counter leave no doubt and show
progress through the review.

## 33. Timecode comes from exact counts
**Chose:** audio is decoded once by ffmpeg to a WAV at upload and its sample count is the length; a video's length
is its own packet count. **Considered:** the container's duration; the browser's decode. **Why:** one MP3 showed
three different lengths on three uploads; NLE exports need exact frames.

## 34. Edits never overlap; ripple by default; stereo in two lanes
**Partly superseded by #145 and #146** (no Leave gaps toggle, no ripple delete). **Chose:** edges clamp to neighbors and
file ends; ripple delete with a Leave gaps toggle; two lanes for stereo, one mixed lane for 3+. **Considered:** merging
on drag; showing every channel. **Why:** one edge silently changing another is a surprise; more than two lanes get too
thin.

## 35. A code map instead of doc comments
**Chose:** no JSDoc; `docs/CODE_MAP.md` gives every file one line, kept current by a unit test. **Considered:**
JSDoc; `.d.ts` files; documented barrel files. **Why:** comment blocks are noise to the user, and one map is easy to
read and can't go stale.

## 36. Playhead, selection and playback settings from use
**Partly superseded:** Skip silences is on by default since 1.2.1, and frame steps are heard too (#133).
**Chose:** a triangle playhead; empty clicks clear the selection; follow-scroll at ¾ by default; scrub audio only
while dragging; Snapping on; Skip silences off; Detection as a collapsible column or drawer. **Considered:** a knob;
hover audio; phone tabs. **Why:** each came from hands-on testing.

## 37. The window is the app: no page scroll
**Chose:** the shell is exactly the window's height; the timeline keeps its height and the viewer takes the rest.
**Considered:** page scroll; a fixed 16:9 viewer. **Why:** an editor should behave like a desktop app, with every
control in view.

## 38. After a cut, the timeline runs on sequence time
**Superseded by #145 and #146** (nothing is cut on the timeline).
**Chose:** a cut keeps the regions and adds `cuts`; one mapping (`buildSequence`) turns them into sequence time.
Ripple seeks over removed parts; gaps mutes them. **Considered:** rewriting regions on cut; a timer for gaps.
**Why:** one mapping means one place for off-by-one bugs.

## 39. Tiny components over class-string modules; commit as you go
**Chose:** a constant lives where it's used; shared styling becomes a tiny component; small commits, each approved.
**Considered:** a module per constant; one review per day. **Why:** a file per string is bloat, and a 68-file daily
diff was too much to review.

## 40. Split big components by job
**Chose:** `TimelineTrack.tsx` (432 lines) split into hooks, small components and `lib/` helpers, and the rule
applies to any component. **Considered:** a `.tsx` line limit. **Why:** one job per file reads better, and a line
limit splits by count, not meaning.

## 41. No shared clock or canvas memoization (measured)
**Chose:** leave the canvas and time readers as they are. **Considered:** one shared animation-frame clock;
memoized canvas inputs. **Why:** measured: a selection repaints zero times and a second of playback twice. Revisit
if playback stutters (issue #11).

## 42. Comments state a why, never a what
**Chose:** comments only for quirks, floating-point traps and decided trade-offs; 93 restating comments removed.
**Considered:** no comments; a comment per function. **Why:** a "what" drifts from the code; a "why" stops someone
"fixing" code that's right.

## 43. Waveform bars on a source grid; playhead on whole pixels
**Partly superseded by #119** (a continuous shape instead of bars; the grid stays).
**Chose:** bars numbered from the file's start, offsets rounded once, painted in the scroll's frame; the playhead
on the follow scroll's pixel. **Considered:** binning from the view's edge. **Why:** that binning made the waveform
boil on every scroll.

## 44. Reverse video through WebCodecs, stepping as fallback
**Chose:** WebCodecs decodes frames forward from an ffprobe packet index and shows them backward; stepping is the
fallback. **Considered:** stepping only; mp4box.js. **Why:** stepping long-GOP video is choppy, and the index covers
MKV and WebM.

## 45. Scrub audio as raw 48 kHz stereo, decoded on first use
**Partly superseded by #138** (decoded while the file loads).
**Chose:** headerless 16-bit 48 kHz stereo `scrub.pcm`, decoded on the first scrub request and cached.
**Considered:** a WAV; decoding at upload; `-ss` per chunk. **Why:** sample *n* sits at byte *n* × 4, and uploads
don't pay for an unused feature.

## 46. Uploads can be canceled
**Chose:** `uploadMedia` takes an `AbortSignal` and settles as `stored`, `failed` or `canceled`; no timeout.
**Considered:** `onloadend` as a catch-all; an upload timeout. **Why:** each ending maps to one outcome, and a big
local upload is slow, not stuck.

## 47. The tape worklet is bundled by rolldown
**Chose:** `scripts/buildWorklet.ts` bundles the worklet and its tested `lib/tape` code before `dev` and `build`.
**Considered:** TypeScript's transpiler; a blob URL. **Why:** Turbopack doesn't compile `audioWorklet.addModule`,
and one tested source beats a copy.

## 48. The tape clock reaches displays through a context
**Chose:** one tape clock per file, read through `TapeClockContext` with `useSyncExternalStore`, extrapolated from
worklet reports. **Considered:** a prop through every layer; seeking the element along with the tape. **Why:**
every display gets it without prop threading.

## 49. Scrub audio follows the pointer on a second tape
**Superseded by #51.** **Chose:** a tape whose rate chases the pointer's position within ±4×. **Why:** a rate from
speed alone drifted from the pointer.

## 50. WebCodecs takes over only once it has drawn
**Chose:** stepping continues until WebCodecs draws its first picture; a run with no frame in 5 s falls back.
**Considered:** trusting the codec support check. **Why:** Chromium claims H.264 4:4:4, then never outputs.

## 51. Scrubbing matches DaVinci Resolve
**Superseded by #129.** **Chose:** dragging plays ~200 ms normal-pitch snippets, reversed when dragging back, with 5 ms
fades. **Considered:** the pointer-chasing tape of #49. **Why:** the user found tape scrubbing unintelligible; a
recording of Resolve showed 150–250 ms snippets. Its J/L ladder is superseded by #70.

## 52. The shortcut editor confirms inline, without toasts
**Chose:** Reset all confirms inline; a corrupt store falls back to defaults; no recording on touch-only devices.
**Considered:** an undo toast. **Why:** the app has no toast system, and confirming prevents the mistake.

## 53. Playback copies are made automatically
**Chose:** a file the browser can't play gets an H.264/AAC copy straight away. **Considered:** a "Create a proxy?"
prompt; H.265; VP9. **Why:** a prompt is friction, a black viewer looks broken, and H.264 plays everywhere.

## 54. Playability is asked, then watched
**Chose:** ask `MediaCapabilities` with the probe's exact codec string, then let an error or a zero-width picture
overrule a "yes". **Considered:** `canPlayType` alone; waiting for the element. **Why:** the probe answer is
instant, and the element catches false claims.

## 55. The playback copy proves it's frame-exact
**Chose:** `-fps_mode passthrough`, then the copy's packets are counted against the original's; a mismatch is thrown
away. VideoToolbox or NVENC first, libx264 as fallback. **Considered:** VAAPI and Quick Sync. **Why:** a cheap check
beats trusting the encoder.

## 56. Jobs run in an in-process queue, polled
**Chose:** one queue on `globalThis` runs copies one at a time; the page polls a status route. **Considered:**
server-sent events; a job file. **Why:** polling localhost is trivial, and `globalThis` survives Next loading a
module twice.

## 57. The copy swaps in on the element, not through React
**Chose:** `useCopySource` sets the video's `src` directly after saving its time and play state. **Considered:**
changing the `src` prop. **Why:** the browser resets to 0 before any effect can read the time.

## 58. Camera raw is caught by extension
**Chose:** `.braw` and `.r3d` get the way-forward message before upload. **Considered:** waiting for ffprobe to
fail. **Why:** raw clips are huge and ffmpeg can't read them; the server still refuses them. See issue #9.

## 59. Export hints say what a format is for
**Chose:** MP4 "plays almost anywhere", ProRes/PCM QuickTime "opens in every major editor". **Considered:** a
Linux Resolve hint; PCM in MP4. **Why:** ProRes/PCM already works everywhere without a codec lesson.

## 60. Media exports cut with segment filters
**Chose:** `segment`/`asegment` split at exact frames and samples, then `concat` joins the kept pieces.
**Considered:** `split` + `trim`; `-ss` per clip; `select`. **Why:** memory stays flat, and a test pins 93 frames
and 148,949 samples in every format.

## 61. Copies and exports share one job queue
**Partly superseded by #151** (a second, background lane).
**Chose:** `createJobQueue`, keyed `<media>:copy` and `<media>:export:<id>`. **Considered:** a queue per kind.
**Why:** both are full encodes; running them together only slows both.

## 62. MIT license
**Chose:** MIT, with a README note crediting what inspired the workflow. **Considered:** Apache 2.0; GPL. **Why:**
the most common and best understood license, right for a portfolio piece.

## 63. LAN mode for testing on a phone
**Chose:** `pnpm dev:lan` binds to the network address with a per-run token in an HttpOnly, SameSite=Strict cookie.
**Considered:** `0.0.0.0`; a tunnel service. **Why:** the phone needs only the local network, and the token keeps
others out.

## 64. Taller lanes instead of a resizable timeline
**Partly superseded by #106 and #116** (the timeline is resizable too; the 64 px minimum stays).
**Chose:** every waveform lane is at least 64 px; the viewer takes the rest. **Considered:** a draggable timeline
edge. **Why:** iPhone lanes were a squiggle, and a minimum fixes it with no new control.

## 65. Export progress streams; a dropped stream cancels
**Chose:** one long request of JSON lines; when it drops, the server cancels. **Considered:** polling with a timeout.
**Why:** closing the tab must stop ffmpeg, and background tabs slow timers to about once a minute.

## 66. Leave gaps in an export mutes instead of cutting
**Superseded by #145.** **Chose:** a gapped export keeps every frame and silences removed audio at exact samples.
**Considered:** always rippling; `volume`'s time switch. **Why:** the file stays in sync with other cameras.

## 67. Shuttle keeps the pitch; tape pitch is a setting
**Chose:** faster J/L play at normal pitch (`preservesPitch` forward, overlap-added grains in reverse); Tape-style
pitch in Settings. **Considered:** tape pitch by default; a time-stretch library. **Why:** chipmunk voices read as
broken.

## 68. Editor exports are written in the page
**Chose:** `toNleTimeline` describes the edit once, and each format is a pure writer saved as a download.
**Considered:** a server route per format. **Why:** the server adds nothing. Paths are relative (#90).

## 69. EDL reels and track codes
**Superseded by #144** (the EDL is removed). **Chose:** the reel is the file's base name (8 characters of A–Z, 0–9, _),
tracks `AA/V`, `B`, `AA` or `A`, plus `FROM CLIP NAME` and `SOURCE FILE` comments. **Considered:** reel `AX`. **Why:**
Avid matches media by reel.

## 70. J/L step in quarters up to 2×
**Chose:** 1, 1.25, 1.5, 1.75, 2, then 3 and 4×. **Considered:** stopping at 2×; #51's ladder. **Why:** quarter steps
keep speech clear longer, and 3–4× stay for skimming.

## 71. FCPXML is one writer at two versions
**Superseded by #137.** **Chose:** Resolve gets 1.9 and Final Cut 1.11 from one writer: an asset and a spine, with
`<gap>`s for gaps. **Considered:** a writer per app. **Why:** the apps differ only in version (Final Cut also needs
#94).

## 72. Audio files go to editors at 29.97 drop-frame
**Superseded by #74 and #75.** **Chose:** a fixed 29.97 DF editor rate for audio-only edits, clips rounded outward.
**Why:** editors reject 100 fps, and rounding outward never clips a word.

## 73. Audio files show a DAW-style clock
**Chose:** `0:00:12.34` everywhere a timecode appears for audio-only files. **Considered:** `00:00:12:34`;
milliseconds. **Why:** Pro Tools and Logic read this way, and the dot says these aren't frames.

## 74. Audio files choose their editor frame rate
**Chose:** a Frame rate submenu for audio files, remembered per browser; a Broadcast Wave start sets the timeline's
start. **Considered:** a fixed rate; a dialog each time; a rate for video too. **Why:** the rate should match the
project.

## 75. Editor rates for audio: 23.976 to 60, 29.97 by default
**Chose:** 23.976, 24, 25, 29.97, 30, 50, 60. **Considered:** drop-frame and 59.94 in the list. **Why:** a simpler
list of common project rates.

## 76. Three text levels and one menu-row shape
**Chose:** titles 16 px semibold, headings 12 px uppercase muted, rows 14 px; menu rows 32 px (44 on touch).
**Considered:** 12 px headings in the text color. **Why:** headings read like items, and uneven rows let hovers
touch.

## 77. Transport: speed, volume and one mute
**Chose:** no frame-step buttons (←/→ step), a `1×` speed menu, a volume slider, and a green mute on the track
header. **Considered:** an `M` button; red or amber mute. **Why:** agreed from a mockup; red already means "remove".
The volume slider and the mute later moved into one popover (#122).

## 78. Exports remove the silences even without Cut
**Superseded by #146** (there's no Cut: every export cuts every region out).
**Chose:** before Cut, an export applies the regions marked remove; after, the cut sequence. **Considered:**
exporting as shown; a prompt. **Why:** an unchanged file looks like the app failed.

## 79. Deleting a clip joins it to the silences beside it
**Superseded by #146** (there are no clips; marking a sound silent joins it the same way).
**Chose:** silence, deleted clip and silence become one removal; a kept neighbor stays separate. **Considered:**
three touching regions. **Why:** one long silence is what the person meant.

## 80. Silero VAD moves to Phase 2
**Chose:** AI speech detection becomes backlog issue #7; #3 still says how. **Why:** about a day of work for an
opt-in feature, while dB detection already does the job.

## 81. Export becomes a split button
**Chose:** after the first export, the main part repeats it (`Export MP4`) and the arrow opens the menu.
**Considered:** highlighting the last choice. **Why:** re-exporting after more edits is the common case.

## 82. Export is disabled when nothing would change
**Chose:** Export is disabled when everything is silence, or nothing is marked remove. **Considered:** an export
that answers with a message. **Why:** a disabled button can't hand back a misleading file.

## 83. axe checks accessibility in the e2e suite
**Chose:** `@axe-core/playwright` audits the main screens in light, dark and on a phone; open menus on their own.
**Considered:** a manual checklist; Lighthouse. **Why:** it fails on regressions inside tests we already run.

## 84. A bound key always wins over the focused control
**Chose:** bound Space, Enter and Tab run their action, not the focused button's; text fields, sliders and open
menus keep their keys. **Considered:** browser defaults; reserving Tab. **Why:** Space must never repeat the last
click, and the keymap is the user's.

## 85. LAN mode serves HTTPS with mkcert
**Chose:** `pnpm dev:lan` gets a certificate from the user's mkcert; the cookie is Secure. **Considered:** Next's
`--experimental-https` (silently fell back to HTTP on Linux). **Why:** iPhone Safari runs AudioWorklet only on
secure pages.

## 86. One shared audio context, unlocked on the first tap
**Chose:** one page-wide `AudioContext`, resumed by the first `touchend`, click or key. **Considered:** a context
per tape. **Why:** iOS accepts no other unlock, so scrub audio was silent on an iPhone.

## 87. A touch overlay for filming touch bugs
**Chose:** `pnpm dev:lan --touch-debug` draws circles under fingers and logs touch events. **Considered:** remote
Safari debugging (needs a Mac). **Why:** pinch-to-zoom was fixed from one recording with it.

## 88. Settings is a bottom sheet on phones
**Chose:** below 640 px the gear opens a sheet with 44 px rows; Theme opens in place. **Considered:** expanding
Theme inside the dropdown. **Why:** the submenu ran off a phone screen.

## 89. Phone sheets drag to close; Export is one too
**Chose:** one `BottomSheet` whose grab bar follows the finger; Export puts editors on an inner page.
**Considered:** one tall Export sheet; no drag. **Why:** iPhone users expect to swipe a sheet away.

## 90. Editor timelines point at the original by a relative path
**Partly superseded by #137** (Resolve). **Chose:** XML, FCPXML and OTIO name the bare file, so a timeline saved
beside the original links on import. **Considered:** `file:///name`. **Why:** that pointed at the root of the disk
(confirmed in Resolve and Premiere).

## 91. Editor exports write the standard frame rate
**Chose:** a rate within 0.001 fps of a standard one (2997/100) is written as it (30000/1001); counts don't change.
**Considered:** the file's own rate. **Why:** Final Cut rejects odd frame durations, and Premiere's cuts slipped.

## 92. Premiere XML always has a video section, with linked clips
**Chose:** audio-only sequences still get a video format; each clip's pieces link to each other. **Why:** Premiere
found "no sequences" without a video section.

## 93. Playback copies start from no output
**Chose:** each encoder attempt deletes the working file first. **Why:** a failed NVENC left an empty file that
libx264 refused to overwrite, so machines without an NVIDIA GPU got no copy. Found by CI.

## 94. Final Cut gets a named project format
**Chose:** `FFVideoFormat1080p2997`-style names; other sizes keep their own format inside a named 1080p project.
**Considered:** unnamed formats; names for Resolve too. **Why:** Final Cut rejected a 640×360 sequence.

## 95. CI on GitHub Actions; backlog in issues; `main` unprotected
**Partly superseded:** `main` is protected since the repo went public, and CI runs as parallel jobs (issue #160).
**Chose:** one `verify` job mirrors the pre-push hook; the backlog is issues on a Kanban board. **Considered:** split
CI jobs; Pro for protection. **Why:** one job matches the hook, and protection needs Pro on a private repo.

## 96. Day branches merge through pull requests
**Chose:** `/day` opens the day's pull request; the user merges on GitHub once CI is green. **Considered:** local
`--no-ff` merges. **Why:** CI checks every change on a clean machine, and the pull request keeps everything together.

## 97. `pnpm setup:system` installs ffmpeg after asking; the app won't start without it
**Chose:** a `pnpm setup:system` script that checks ffmpeg/ffprobe 6+ and mkcert and runs the system's install
command after a yes; `dev` and `start` stop without ffmpeg. **Considered:** a `postinstall` hook; warning and starting
anyway; the name `pnpm setup` (pnpm's own built-in runs instead) or `setup:tools` (vague). **Why:** installs during
`pnpm install` surprise people and break CI, and an app without ffmpeg only fails.

## 98. No "Preparing audio…" status for the first scrub or reverse
**Superseded by #138.** **Chose:** the first J or drag on a long video waits silently while the scrub audio decodes.
**Considered:** a "Preparing audio…" line, planned but never built. **Why:** the wait is a few seconds, once per file,
so the status isn't worth building; dropped at the Sprint 6 audit.

## 99. Semantic versioning, with a CHANGELOG in the repo
**Chose:** versions follow semantic versioning from 1.0.0, each tagged on `main`; `CHANGELOG.md` (Keep a Changelog)
records every version, and its section is the GitHub release's notes. **Considered:** release notes on GitHub only.
**Why:** the history travels with the code, to a clone or to another host such as GitLab.

## 100. Versions by size, with GitHub milestones
**Chose:** patch for copy and bug fixes, minor for small features, major for big ones (VAD, BRAW); each release is a
milestone holding its issues, and ROADMAP keeps the order and goals. Branches are named for their release.
**Considered:** strict semver (major only for breaking changes); item lists in ROADMAP. **Why:** an app has no API to
break, and one list per item in milestones can't drift from the file.

## 101. Postmortem: house rules
**Chose:** keep CODE_MAP (its check reads tracked and staged files), keep the formulas and remove repetition, trim
CLAUDE.md by moving workflow into skills (`/commit`, `/qa`, `/release`), get verify under 5 minutes. **Considered:**
dropping CODE_MAP and the docs. **Why:** they make the code readable without a black box; the cost was friction.

## 102. One job per file
**Chose:** a helper used by one module stays private in it; max-lines-per-function 30, max-statements removed;
complexity 8, max-params 3 and 80 columns kept. **Considered:** keeping one function per file. **Why:** 46 tiny
single-use modules added files and tests without clarity; branching, not length, is what makes code hard to follow.

## 103. Postmortem: code findings
**Chose:** log ffmpeg's error tail in the terminal on failure (#38); replace fixed e2e sleeps with waits on real
state (#30). **Considered:** the effects, lint exceptions and silent catches, all fine. **Why:** both findings hide
what went wrong, which matters more now that the repo is public.

## 104. Scope: silence only
**Chose:** no transcription of any kind, including filler words (#13) and SRT. **Considered:** a transcript view with
SRT export. **Why:** the app finds and removes silence; transcription invites text-based editing requests.

## 105. Postmortem cuts
**Chose:** close syncing sources (#8), the standalone audio engine (#25), the in-browser PWA (#23) and high frame
rates (#27, reopenable); merge reverse with WebCodecs (#15) into smooth scrubbing (#10). **Considered:** keeping them
as P3. **Why:** small quality-of-life features first, then VAD; one frame cache serves both scrubbing and reverse.

## 106. A resizable timeline on top of taller lanes
**Chose:** drag the timeline's top edge to trade height with the viewer, remembered, with the 64 px lane minimum from
#64 kept (#46). **Considered:** the minimum alone, as decided in Sprint 4. **Why:** real waveforms and the blade tool
are about placing cuts by eye, which needs a bigger waveform on demand.

## 107. The upload panel alone before a file opens
**Chose:** with no file open, only the header and a full upload panel show, with progress in the same panel and no
Detection toggle (#47). **Considered:** the editor's layout with placeholder notes, so nothing moves. **Why:** empty
panels look unfinished, and the editor appearing when the file is ready is the expected change.

## 108. Merging through `/merge`, and merged branches deleted
**Chose:** a `/merge` skill only the user can start, which shows the pull request, refuses unless `verify` passed
and it merges cleanly, asks once and never uses `--admin`; every merge ends by deleting merged branches. **Considered:**
never merging. **Why:** the user wants merges done for them, but only when they explicitly ask.

## 109. Imports in five groups, sorted by lint
**Chose:** packages, then every `import type` line (top-level, no inline `type`), then `@/lib`, `@/components` and
`./`, each sorted by path, enforced and fixed by `eslint-plugin-simple-import-sort`. **Considered:** grouping by hand;
`import/order`. **Why:** the user's grouping reads well, and an autofix keeps it with no effort.

## 110. Formatting rules from `@stylistic`
**Chose:** the eight formatting rules from `@stylistic/eslint-plugin`; its `list-style` replaces the three object
rules, limited to braces. **Considered:** keeping ESLint's own. **Why:** ESLint deprecated its formatting rules and
will remove them; the new rules also caught three missing trailing commas and one crowded object.

## 111. A process cap for everything outside the job queue
**Chose:** one server-wide cap on ffmpeg and ffprobe runs outside the copy and export queue, at half the cores and
at least 2; the rest wait in order. **Considered:** a fixed number; putting every run on the one-at-a-time queue.
**Why:** many uploads at once started one process each with no limit (#16). Half the cores scales with the computer
and keeps it usable, while uploads still read in parallel; the queue would make each upload wait for exports.

## 112. The board follows milestones, not sprints
**Partly superseded by #121** (a Sprint field is back).
**Chose:** columns Backlog (no scheduled milestone), Ready (triaged into a milestone), Up next (the current
milestone), In progress (its branch exists), In review (pull request open) and Done; no Sprint field and no days in
any description. Branches and pull requests move cards (`pnpm card`), GitHub moves merged or closed issues to Done,
and anyone may move cards into Up next at any time. Priority is a P0–P3 label from the milestone's ROADMAP row, not a
board field, so it shows on GitHub and the board alike and can't drift; branches are made from their issue
(`gh issue develop`) so GitHub links them. **Considered:** keeping the sprint columns; a GitHub Action
moving cards on push. **Why:** since 1.0.0 the work goes by milestone with a branch per issue, and the sprint
columns (Friday triage, Monday planning, day branches) no longer matched. An Action can't edit a user-owned board
with the repo's token, so it would need a personal token stored as a secret; the steps already in `/day`, `/merge`
and `/release` move cards without one.

## 113. The empty screen is only the upload panel
**Chose:** before a file is ready, only the header (theme and Settings only) and one upload panel centered in
the workspace, under a 24 px page heading, "Find and remove silences in audio and video". Upload and playback-copy
progress stay in that panel, the whole workspace takes a dropped file, and the editor's layout appears once, when
the file is ready. **Considered:** keeping the editor's layout with placeholder notes ("The timeline appears here.")
so nothing moves when the file opens; a 16 px heading. **Why:** the placeholders looked unfinished and the Detection
toggle opened an empty panel; the layout still changes only once. At 16 px the heading matched the drop prompt
beside it, so neither read as the title.

## 114. The board's order is the queue, and the work checks every column
**Chose:** `pnpm board`, run before every task: In progress needs the issue's branch, In review an open pull request
that closes it, Done a closed issue, and a card without them goes back (to Up next when nothing has started). Up
next is read top to bottom, each card at least as urgent as those below and the top one P0, so dragging a card to
the top makes it the next task; Ready is sorted by priority. **Considered:** a GitHub Action reacting to each move;
sorting Up next by its labels. **Why:** a person, a PM or the owner, moves cards by hand and mistakes happen, so the
board is checked against branches and pull requests rather than trusted. An Action would need a personal token
stored as a secret; running before every task catches a move before anything is picked. Sorting by label would undo
a PM's drag, so the order wins and the labels follow it.

## 115. Scope: no audio cleanup or voice isolation
**Partly superseded by #145** (no gaps, only cuts).
**Chose:** the app only cuts or leaves gaps where nobody is speaking, and never changes how the kept audio sounds: no
noise reduction ("clean up audio"), voice isolation or music removal. The README says so near the top, and any
chatbot tools tell the chatbot it can't isolate voices, so a request for one gets an honest answer and the closest
thing the app does. **Considered:** a "Clean up voice" option with DeepFilterNet3 (MIT or Apache-2.0, runs locally
through ONNX), about two to four weeks with previews, exact-length rendering and cleaned media for timelines;
ffmpeg's built-in `afftdn` and `arnndn` filters on export only; Demucs for separating voice from music (heavy, its
trained weights' license unclear); paid cloud services (media would leave the computer). **Why:** like
transcription (#104), it turns a focused tool into an audio editor. The name is the scope.

## 116. A draggable timeline edge, on top of the lane minimum
**Chose:** drag the gap above the timeline to resize it, remembered, with the 64 px lanes (#64) as its floor and
120 px kept for the picture, with the transport whole; the grid's row sizing does the limits, so a drag sets one
number, and only the stage's minimum is measured (at first the 120 px counted the transport too, which squeezed the
picture out of view on a phone; #121).
The grip shows on phones too, with a 24 px touch area. **Considered:** a fixed set of sizes (S, M, L); hiding the
grip on phones. **Why:** real waveforms and the blade tool (1.1.0) are about placing things by eye, and the right
size depends on the file and the screen; on a phone in landscape a taller timeline helps most.

## 117. Splits as frames in the document, not as regions
**Superseded by #146** (a split makes two regions that touch).
**Chose:** the blade (B) stores a split as a source frame in the document's `splits` before a cut, and as two
touching kept ranges after one; B on a split joins the pieces; the reducer drops splits an edit made pointless.
**Considered:** a zero-length region of a new kind (every region reader, the silence stepper, labels and exports,
would have to skip it); a blade mode that splits where you click (a mode to leave, and nothing for the keyboard).
**Why:** regions stay silences, clips come from one place (`findClips`), and B at the playhead works the same from
the keyboard, the toolbar and a phone.

## 118. Cuts show as touching clips with rounded corners
**Superseded by #146** (there are no clips to show).
**Chose:** every clip has 6 px corners and its own 1 px edge, and clips touch, so a cut (a removed silence or a blade
split) is two edges side by side with a notch where the corners meet. The playhead stays 2 px in the text color,
which the gray clip edges never match.
**Considered:** a through-edit mark (Final Cut's dotted line, Premiere's triangles), which made a split look unlike a
cut silence; a gap between clips for the playhead to sit in (Resolve), wasted width at every cut; a 1 px bevel (Avid),
a style nothing else in the app uses; a 1 px or colored playhead, which blended with the edges or needed a new color
per theme; Reason's cut-off corners, close but a clip path instead of one class.
**Why:** one look for every cut, the least code, and nothing about the playhead, spacing or edge widths changes.

## 119. Waveforms as a continuous shape
**Partly superseded by #130** (no blending past the peaks). **Chose:** one column per device pixel, edge to edge, each
from the lowest to the highest sample under it, so the waveform reads as one filled shape as in editors and DAWs; peaks
every 80 samples of the 16 kHz analysis audio (5 ms); zoomed in past them, columns blend the two nearest peaks.
**Considered:** the 2 px bars with 1 px gaps, which hid where a word starts; turning into the sample line at deep zoom,
which needs zoom past one frame and samples loaded on demand; finer peaks with no blending. **Why:** cuts sit on whole
frames, so samples inside a frame can't place a cut more exactly; at the deepest zoom an audio file's frame (10 ms) is
24 px wide, and blending keeps the shape smooth there at about 2.9 MB an hour of mono audio.

## 120. Markdown wraps at 120 characters
**Chose:** prose in every markdown file wraps at 120 characters; tables, headings, links and badges, HTML and code
blocks stay on one line. **Considered:** 80, like the code, which breaks long sentences too often; one sentence per
line, which keeps diffs smallest but reads unevenly in a terminal; no wrapping, which leaves line width to each
editor. **Why:** the docs already wrap at 120, it reads well in a terminal and a side-by-side diff, and GitHub joins
the lines, so readers never see where they break.

## 121. Weekly sprints on top of milestones
**Partly supersedes #112** (no Sprint field). **Chose:** one-week sprints, Monday to Sunday, as a Sprint iteration
field on the board, numbered on from the six before 1.0.0 (Sprint 7 starts 2026-12-07). `/sprint` reviews the last
week, keeps a short retro and plans a goal and issues sized to the last sprint's pace; `pnpm board` moves the
running sprint's work into Up next and reports what's left from earlier ones. Milestones still decide what ships.
**Considered:** Up next as the sprint, with the goal in ROADMAP only, which keeps no sprint history in GitHub.
**Why:** the tooling is steady enough now that a weekly goal and review help more than they cost, the way a small
startup team works.

## 122. Toolbars that never wrap, and no Keep
**Partly superseded by #145 and #146** (no Leave gaps, Ripple delete or Split clip buttons). **Partly supersedes #77**
(mute on the track header). **Chose:** the transport and the timeline toolbar are one row from tablet up, and the
timeline's on phones too, so resizing the window never moves a row. Skip silences is an icon toggle, the stepper reads
`‹ 2/3 ›` at every width, and volume is a speaker button opening a vertical slider with the mute under it. The
timeline's left side is a `Timeline` heading and the channel badge (the badge alone on phones), with the selection's
name after a divider; the track name and its mute are gone. Keep is gone too: a kept silence played and exported exactly
like a deleted marker. Delete is the first tool, always there and disabled with nothing selected, then Split clip,
Ripple delete, Leave gaps, Snapping and zoom, from one spot to the whole timeline to the view. Phones drop the zoom
buttons; pinch zooms. **Considered:** a ⋯ menu for the rarer tools, which hides Snapping's and Leave gaps' state;
swapping the tools for the selection's actions, which changes the row under the finger; the track name on the waveform,
which covers it. **Why:** rows that wrapped and labels that changed length made the app wobble while resizing (#122),
and two buttons with one result confused people (#124).

## 123. Canvas sized by its cost, HTML for anything you touch
**Chose:** the timeline paints what's dense and takes no input on canvases, sized by their cost: the waveform's
big canvas isn't redrawn while the window is resized (the browser stretches its last picture, and it repaints once,
150 ms after the resize stops), while the ruler's ticks and timecodes have a 32 px canvas of their own, repainted
on every frame of a resize, scroll or zoom from the scroller's own geometry, well under a millisecond. Everything
clickable or focusable (regions, clips, handles, the ruler's hit area), the playhead and the L and R lane labels
are HTML, placed in percent of the zoomed content. **Considered:** one canvas redrawn every frame, about 10 ms a
frame in Firefox, which made the window wobble (#122); the ruler's labels as HTML text, which didn't stretch but
drifted from the stretched ticks during a drag; everything on one canvas, which needs hand-written hit testing,
focus and screen reader support. **Why:** a canvas is for pixels the browser can't lay out cheaply, and only a small
one can afford a repaint every frame; the browser lays out, hit-tests and announces HTML for free.

## 124. Fades at cuts as separate blends, not acrossfade
**Chose:** a ripple export with fades splits the audio three ways (the bodies between blends, the outgoing ends,
the incoming starts), cuts each copy in order with one `asegment`, mixes each blend from `afade` out and in with
`amix=normalize=0`, and joins everything with one `concat`. **Considered:** a chain of `acrossfade`, which on
ffmpeg 6.1 stopped after the first join whenever its pieces came from `asegment` or the graph had video; `atrim`
per piece, which holds decoded audio until later pieces are reached. **Why:** every copy streams once, front to
back, so memory stays flat, and each blend's edges are exact samples a test can pin.

## 125. Mock first, try the feel live, then finish
**Chose:** every visible change starts as a mockup the user approves; when feel matters, a rough prototype in the
real app (no tests or docs, two options behind a temporary switch) is tried before anything is finished. **Considered:**
building it properly and adjusting after, as before. **Why:** the volume meter's phone drawer (#6) was finished, with
tests, docs, QA and screenshots, before anyone used it; tried live, it felt wrong and all of it was rewritten. Mono
centering was built before the NLEs were checked and replaced too. A rough prototype costs minutes to throw away.

## 126. Device tests on phones, every test on desktop
**Chose:** `pnpm verify` and CI run every end-to-end test on desktop Chromium, and on the phones only those that
depend on the device: layout and touch on the Pixel and iPhone, WebKit's playback on the iPhone (the lists are in
`playwright.config.ts`). `pnpm verify:devices` runs everything everywhere, from `/qa` and `/release`. **Considered:**
every test on all three devices, as before (714 runs, where exports, detection and the server don't depend on the
screen). **Why:** 238 fewer runs per verify, and the full device run still happens before anything ships.

## 127. The volume meter acts like a real meter
**Chose:** it moves only while the media plays: playback, J reverse, scrubbing, and the frame of audio a frame step
plays. When playback stops, the bars fall to the floor and the peak hold clears, as on an NLE or a DAW; a jump that
plays nothing leaves it at rest. It shows the file's own level, so the volume slider doesn't change it; while muted it
still moves, the whole meter drawn at 40% opacity, so it reads as measuring with the sound off; dragging with Scrub
audio off moves it too. It has a peak hold and a clip light, on the IEC 60268-18 scale but with a quicker fall than its
20 dB in 1.7 s: full scale to the floor in 1.5 s, picked by feel in the dev app. It sits at the timeline's right edge,
beside the lanes it measures, in the same column at every width (narrower on phones). It always has two bars: a mono
file lights both, as it plays through both speakers. A scale label that doesn't fit is left out, never cut off, and once
the bars are at rest the meter stops drawing. **Considered:** showing the level at the playhead while paused, as 1.2.0
did; stopping the meter when muted, like a track mute in Resolve; a loudness (LUFS) meter; one centered bar for mono; a
drawer over the viewer on phones, dropped after a live try (it read as on while hidden, vanished when a desktop window
narrowed, and a tall timeline squashed it); the IEC fall, which took about 5 s to settle after a pause; a separate 0.4 s
drop on stop, which felt abrupt; graying the muted meter out, which hid its zone colors; dimming only its bars. **Why:**
a meter that moves when nothing plays reads as broken. Here the meter also shows the level against the detection
threshold, which still matters with the sound off, and the app's mute is a listening control, not a track mute. Resolve,
Premiere and Final Cut Pro show their output on both bars. A cut-off label reads as a different time, and drawing
nothing at rest keeps an idle page free.

## 128. Detection listens above 80 Hz
**Chose:** detection measures each window's level after an 80 Hz high-pass filter (2nd-order Butterworth) on the
analysis mix. The waveform and the meter still show the unfiltered audio. **Considered:** a 20 Hz filter, only cutting
what's below hearing, which left a 10 Hz rumble at −41 to −45 dB, so a −45 dB threshold still counted it as speech;
filtering in ffmpeg's analysis decode, which would also hide the file's bass from the waveform and the meter. **Why:**
80 Hz is the usual voice low cut, below the lowest speaking voices. Infrasound, mains hum and room rumble aren't speech,
so they shouldn't hold a silence open.

## 129. Scrubbing drives the tape, and the playhead stays on the pointer
**Supersedes #51.** **Chose:** dragging moves a tape that chases the pointer, as in #49, but at normal pitch: the J/L
grains (REVERSE_PLAYBACK §13) at any speed up to 16×, reversed when dragging back, gliding at the hand's speed between
pointer moves, silent once the hand stops. The playhead, timecode, picture and meter follow the pointer itself; the tape
lands on it within about 15 ms, so whenever the hand stops, what's on screen is what's heard. **Considered:** snippets
(#51); in a screen recording the heard audio matched the playhead at 0.83 during playback but only −0.06 to 0.65 while
scrubbing, because each snippet plays audio away from where the playhead is drawn. Also snippets of what the playhead
crossed, which have the same fault, and the playhead on the tape's position, less the output delay: exact, but it
trailed the pointer and the hover playhead. **Why:** a word has to sound exactly where it's drawn. #49 was
unintelligible because its pitch followed the speed; grains keep it normal.

## 130. The waveform is exact at every zoom, filled to the center
**Chose:** true min and max per column at every zoom, from the peak levels or, past 5 ms per column, from the 48 kHz
scrub audio for the view, filled to the center line. **Considered:** a thin line (Pro Tools, Reaper, Fairlight, where
you redraw samples, which this app doesn't); blending the 5 ms pairs (smooth but invented); a finer pyramid for the
whole file (memory for every file). **Why:** the shape has to be the audio that's heard, and it should keep one look
from the widest zoom to the closest.

## 131. Tape-style scrubbing follows a smoothed speed and stops with the hand
**Chose:** with Tape-style pitch, the scrub's speed follows the hand's motion smoothed in two stages (100 ms, then 30
ms), closes the gap to the pointer over 200 ms, and fades out and moves to the pointer once the hand has been still for
40 ms. **Considered:** the normal-pitch chase (the speed surges with every pixel, and with Tape-style pitch the speed is
the pitch); one longer easing stage (still 4% wobble at 120 ms, and slower); winding down to the pointer after the hand
stops (0.3–0.5 s of sound after a fast drag, and the sound 130 ms behind the hand). **Why:** measured against a Reaper
recording of the same clip, it keeps the voice's harmonics and stops with the hand (REVERSE_PLAYBACK §14).

## 132. A second player makes skips seamless
**Chose:** two video elements for one file: while one plays, the other waits muted just before the next clip, starts
early and swaps places with it at the cut. The plain seek stays for when the second isn't ready. **Considered:** seeking
earlier (the jump was already on time; the seek itself is the stall); playing the sound apart from the picture (the
picture still stalls, and the two have to be kept in step). **Why:** a seek in a playing video costs 50–200 ms, so the
shortest skips took longer than the silence they removed. With two players, 33 skips measured in Chromium and Firefox
had no gap in the sound.

## 133. A frame step plays its frame
**Chose:** with Scrub audio on, each step plays the frame it lands on, forward at normal speed whichever way you step;
in an audio file, where a step is 10 ms, it plays 40 ms. **Considered:** playing a step back in reverse (the word is
easier to recognize forward); exactly 10 ms in audio files (too short to make out); its own setting (Scrub audio
already says whether moving the playhead is heard). **Why:** finding a word's first frame takes the ear, and other
editors do it.

## 134. Up and Down stop at every edge, and Up goes forward
**Chose:** ↑ moves the playhead to the next edge and ↓ to the previous one: every start and end of a clip or silence,
each split, and the ends of the file. The `‹ 2/3 ›` stepper still goes from silence to silence. **Considered:** silence
starts only (it skips where each silence ends, half the places worth checking); ↑ for back and ↓ for forward, as
Premiere, Resolve and Final Cut have it. **Why:** checking a cut means looking at both its sides, and the user expects
up to move forward; the shortcut editor can swap them.

## 135. Exports even out a frame rate that varies
**Partly superseded by #145** (Leave gaps is gone). **Chose:** a video export of a variable frame rate file first evens
the picture out to its average rate, repeating or dropping frames, then cuts it. Steady files, and Leave gaps, keep
every frame as it is. **Considered:** cutting at frame numbers as before (right only at a steady rate: a phone clip's
picture ended up 3.3 s from its sound); cutting at each frame's own time (keeps every frame, but the timeline and the
editor exports count frames at the average rate, so the export would no longer match them). **Why:** sound in sync
matters more than a repeated frame nobody sees.

## 136. A frame rate that varies goes to editors at a standard one
**Chose:** an editor timeline of a variable frame rate video uses the standard rate its file claims (a phone's 30), or
the one closest to its average when the claim isn't standard, with each cut on the nearest frame. **Considered:** the
average, as before (Resolve played a 27.01 fps timeline at 24, 11% slow); a warning on import or in the Export menu
(issue #156; nothing is left to warn about); asking for the rate, as audio files do (the file already says). **Why:**
editors place such a file by time, so only the timeline's own rate was wrong, and half a frame is the most a cut moves.

## 137. DaVinci Resolve gets OpenTimelineIO
**Chose:** Resolve's timeline is an `.otio`, the only format where it finds a video saved beside the timeline; now
through Other editors (#144).
**Considered:** FCPXML, as before, with a popup asking for the video's folder (Resolve needs an absolute path there,
which a browser can't know, and it breaks when the files move); Premiere's XML (the same); Resolve's own `.drt` (no
public spec). OTIO can't say drop-frame, so a drop-frame timeline is drop-frame in Resolve only when its project is.
**Why:** it links by itself, survives moving both files together, and needs less code.

## 138. The audio for scrubbing is prepared while a file loads
**Chose:** a last step on the loading bar, `Preparing audio…`, for every file; Cancel on any step closes the file.
**Considered:** a status at the first scrub or reverse; preparing in the background with no status; Cancel during the
playback copy opening the editor without a picture, as before (it read as a failure, and one bar needs one Cancel).
**Why:** it takes about a second per 8 minutes, and a wait on the loading bar is expected, while one at the first scrub
looks like a freeze. The cost is about 350 MB of temporary space per 30 minutes.

## 139. The first frame is time zero
**Chose:** when a file's sound and picture start at different times, the sound shifts to the first frame by whole
samples, for detection, scrubbing and exports. A gap of a frame or more plays from a playback copy; a smaller one plays
the original, so only the preview is off, by less than a frame. Frames a trim hides aren't counted. **Considered:** a
warning, with editor exports refused (cuts would still be wrong); a copy for any gap (phone video would always wait for
one); keeping sound from before the picture (it has no frame to sit on). **Why:** timing is exact, and Firefox plays
these files out of sync while Chrome doesn't, so the original can't be trusted for playback.

## 140. The frames' own times say the rate
**Chose:** a video keeps the rate its file claims only if every frame is within half a frame of it; otherwise it's
variable, at its frames' average, or 60 fps when that's too low to cut on (under film's 23.976). **Considered:**
comparing the two rates ffprobe reports, as before (an MKV reports one for both, so its exports were up to 3.3 s out of
sync); counting a recording with no rate at 60 (a 30 fps one would play at double speed). **Why:** the times are what
players follow, and they're already read to count the frames.

## 141. The analysis worker reads the audio itself
**Chose:** the worker fetches the analysis PCM and folds each chunk into the levels and peaks before reading the next,
keeping only those. **Considered:** the page reading the stream and posting chunks to the worker (it read faster than
the worker worked, so chunks queued: 800 MB at the peak for a 3-hour file); one whole buffer, as before (4 GB). **Why:**
reading at the worker's own pace bounds memory, and every window, bucket and filter state carries across chunks, so
the results match the whole buffer's exactly.

## 142. The editor loads after the upload panel
**Chose:** the start screen loads without the editor, which is most of the app's script, and fetches it as soon as the
page has started, before anyone can pick a file. **Considered:** lazy-loading the shortcut editor too (it's rendered
from the start, so it would load at once anyway); waiting for an idle moment (Safari has no `requestIdleCallback`).
**Why:** measured at a 6x slower processor, the start screen was ready in 616–723 ms instead of 905 ms, and a file
opens as fast as before.

## 143. Every export cross-fades over 4 frames
**Chose:** a 4-frame crossfade centered on each cut, between clips of 5 frames or more, in media exports and every
editor timeline alike. **Considered:** 2 frames as before (#4) and Resolve's default, which Final Cut rejects (it takes
nothing under 4); 4 frames for Final Cut alone. **Why:** Final Cut's limit sets the length, and every export uses it, so
an edit sounds the same wherever it's opened.

## 144. Three editor exports: Premiere, Final Cut and Other editors
**Partly superseded by #152** (Avid isn't listed).
**Chose:** one entry per format: Premiere's FCP7 XML, Final Cut's FCPXML, and one OpenTimelineIO for every other
editor, Resolve and Avid included, with Resolve's drop-frame start correction. The CMX3600 EDL is removed.
**Considered:** keeping the EDL for Avid (it can't carry crossfades: Resolve drops its dissolves and Premiere skips
them, and it links by hand); separate Resolve and Avid entries for the same file. **Why:** every timeline carries
the same crossfades, the menu names three formats instead of five entries, and Media Composer imports OTIO from
2025.6.

## 145. No Leave gaps: every cut closes up
**Supersedes #66.** **Chose:** one way to remove silence: cuts close up, in the timeline, in playback and in every
export. The Leave gaps toggle, gap exports (media files and editor timelines) and their fades are removed.
**Considered:** keeping it; the Mute instead of cut checkbox planned for issue #172. Both keep the silence in, its gaps
are hard edges in editor timelines, and fading them needs another round of tests in every editor. **Why:** the app
removes silence, other silence removers don't offer it, and it halves the export paths.

## 146. Only silent regions are edited; nothing is cut on the timeline
**Partly supersedes #34.** **Chose:** the timeline always shows the whole file, and only its silent regions are edited:
select, trim, delete, split one at the playhead (Split region), or add a half second at the playhead (Add silent
region). Split and Add share one button and one key, B, which follows the playhead: Split on a silence, Add over sound.
Clicking the track moves the playhead there, so the button acts where you clicked. Selecting the sound between two
regions and pressing Delete marks it silent, joined to the regions beside it. Regions added or marked this way are
yours: they stay when a slider changes, while detected silences are found again and merge with them where they overlap.
Clips, Ripple delete, Shift+Delete and the condensed view are gone; every export cuts every region out (#145).
**Considered:** keeping Ripple delete as a step (after one, a slider change put the regions back, and the condensed view
hid the skip and stepper); editing clips (a full editor's job, out of scope, #104, #115); two buttons, each grayed where
it can't act (two keys to learn, and B did nothing over sound); keeping trims and deleted markers through a slider
change too (hand edits mixed with fresh detection get confusing fast). **Why:** the app removes silence; it doesn't
edit. The timeline shows what will be removed, and the export does the cutting.

## 147. Sounds trim like silences, mirrored
**Chose:** a selected sound gets trim handles that move the silence beside it: widening the sound trims the silence,
narrowing it grows the silence. A drag stops where either reaches nothing, and on release an emptied one goes and its
neighbors join; an edge of a silence dragged into the next silence joins it too. At the file's edge, a sound's outer
edge dragged inward creates a silence, kept like an added one. **Considered:** keeping trims to silences (reaching a
boundary from the sound's side meant selecting the silence first); stopping at the neighbor without joining (left
two touching regions to delete or mark by hand). **Why:** silence and sound are the same boundary seen from either
side, so both edit the same way, and joining on release ends a drag with the timeline as it looks.

## 148. Drag on a sound to draw a silence
**Chose:** a press on a sound that moves 3 px draws a silence from the press to the pointer, kept on that sound and
joined to a silence it touches; on touch it starts after holding still for 400 ms, since a plain drag pans the
timeline. Release selects it; Esc cancels. **Considered:** Add silent region then two trims (three steps for one
cough); drawing anywhere, across silences (a drag from a silence already trims or selects it). **Why:** marking a
stray sound is the commonest edit after detection, and a drag is what people try first.

## 149. A video shows its first frame and loads on the first tap
**Chose:** the server saves the first frame as a JPEG (ffmpeg, once per upload) and the video shows it until the
first seek; the page's first tap or key calls `load()` on the video; and a seek tells the playhead its time
directly. **Considered:** `#t=0.001` on the source (current iPhones ignore it); starting the video muted and pausing
it (the app follows play and pause closely, so it could set off playback by mistake). **Why:** iPhone Safari loads
nothing for a video until a gesture asks, so it stayed black and ignored seeks for 10 seconds or more.

## 150. The waveform's canvas scrolls with the track
**Chose:** the canvas sits inside the scrolled content, placed in percent like the regions, a view plus an eighth each
side; the samples already fetched are joined in the same render the view changes, and a chunk past each side is
fetched ahead. **Considered:** redrawing faster outside the track (the page hears of a scroll after the browser has
moved the content); half a screen each side (twice the drawing, dropped frames). **Why:** the waveform drifted from
the silences while scrolling and drew coarsely for a frame after each zoom step.

## 151. Videos with distant keyframes play from a background copy
**Chose:** a video whose keyframes are more than 1.25 s apart gets the playback copy (a keyframe each second) without
being asked; it runs on a second, low-priority job lane once the file has opened, and loads into the hidden standby
player, which takes over at the next skip (the other player follows once hidden, or at a pause). **Considered:** parking
the standby player sooner (still stalls when Play is pressed close to a silence); waiting for the copy before opening (a
3-hour file waits about 9 minutes); the one shared lane (it would hold up exports). **Why:** a seek decodes from the
keyframe before it, so a 10-second gap took Firefox up to 550 ms and froze skips; with a keyframe each second it takes
under 50 ms.

## 152. The timeline carries Avid's crossfade details, but Avid isn't listed
**Partly supersedes #144.** **Chose:** every crossfade in the Other editors file also carries the AAF details Avid's
importer requires, as a standard mono audio dissolve; the menu and README name only Resolve. **Considered:** bringing
back the EDL (#144), which carries no crossfades and links by hand; listing Avid as untested. **Why:** Avid rejected the
file without them, and Resolve imports it the same with them. Media Composer First can't open the timeline, so it was
never seen in Avid, and a menu entry is a promise. Avid is listed again once someone confirms the import.

## 153. Corrupt float samples are found once and silenced everywhere
**Chose:** the probe counts NaN and infinite samples in float audio (ffmpeg's `astats`), and only a file that has some
gets a filter that turns them into silence, on every read: detection, playback, scrubbing and exports. **Considered:**
cleaning only detection (AAC and MP3 exports still fail, and playback clicks); running the filter on every file (about
6 seconds per half hour of audio, against 1 for the check). **Why:** one such sample made the rest of the recording
count as silence, so an export could cut out speech.

## 154. Tests keep the docs true
**Chose:** tests that fail when a doc names a file, command, link, section or decision that doesn't exist, when the
shortcut table, the Default theme's colors or the Node.js version differ from the code, and when a file uses a British
spelling. Every release starts with a docs audit. The code and interface rules moved out of CLAUDE.md into files that
load when they're needed. **Considered:** the rule alone, checked by hand. **Why:** the audit after 1.3.2 found docs
describing a removed feature. Tests can't read a description of how something behaves, so the audit covers those.
