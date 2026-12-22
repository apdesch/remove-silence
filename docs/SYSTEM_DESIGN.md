# Remove Silence — System Design

How the app is put together and how its core algorithms work, checked against the code for v1.3.3. What it does is
in [PLAN.md](PLAN.md); the timeline in depth is in [TIMELINE.md](TIMELINE.md); reverse playback in
[REVERSE_PLAYBACK.md](REVERSE_PLAYBACK.md).

Diagrams are [Mermaid](https://mermaid.js.org) and formulas are LaTeX. Both render on GitHub. In VS Code, formulas
render in the built-in Markdown preview; diagrams need the "Markdown Preview Mermaid Support" extension.

- [Architecture](#architecture)
- [User flow](#user-flow)
- [Upload pipeline](#upload-pipeline)
- [Detection pipeline](#detection-pipeline)
- [Playback and timecode](#playback-and-timecode)
- [Timeline rendering](#timeline-rendering)
- [Theme](#theme)
- [Undo and redo](#undo-and-redo)
- [Region lifecycle](#region-lifecycle)
- [Shortcut resolution](#shortcut-resolution)
- [Localhost guard](#localhost-guard)
- [Formulas](#formulas)
- [Key numbers](#key-numbers)

---

## Architecture

Everything runs on your computer. The browser UI talks only to a Next.js server bound to `127.0.0.1`. The server stores
uploads in a private per-user temp folder and does all media work with the installed `ffmpeg` and `ffprobe`. Detection
runs in the browser on audio data the server streams down.

```mermaid
flowchart TB
  subgraph Browser["Browser (your machine)"]
    direction TB
    UI["Editor UI<br/>React"]
    Player["Player<br/>video stage, transport, waveform scrubber"]
    Theme["useTheme<br/>reads html data attributes"]
    History["Edit document + undo history<br/>lib/timeline, lib/history"]
    Keys["Shortcuts<br/>lib/shortcuts"]
    Worker["Analysis Web Worker<br/>levels, runs, regions, peaks"]
    Detect["Detection functions<br/>lib/detect"]
    UI --> Player
    UI --> Theme
    UI --> History
    UI --> Keys
    UI -- "media id" --> Worker
    Worker --> Detect
  end

  subgraph Server["Next.js server on 127.0.0.1"]
    direction TB
    Guard["withLocalGuard<br/>Host, Origin, Sec-Fetch-Site"]
    Health["GET /api/health"]
    Lan["GET /api/lan<br/>phone sign-in, LAN mode only"]
    Upload["POST /api/media"]
    Stream["GET /api/media/:id<br/>range streaming"]
    Pcm["GET /api/media/:id/pcm<br/>16 kHz f32, mono or ?channels=2"]
    Audio["GET /api/media/:id/audio<br/>decoded WAV, range streaming"]
    Scrub["POST, GET /api/media/:id/scrub<br/>prepare, stream; 48 kHz s16 stereo"]
    ScrubStatus["GET /api/media/:id/scrub/status<br/>state + progress, polled"]
    VideoIndex["GET /api/media/:id/video-index<br/>packet index, built on first use"]
    KeyframeGap["GET /api/media/:id/keyframe-gap<br/>longest gap between keyframes, kept"]
    Poster["GET /api/media/:id/poster<br/>first frame as JPEG, made on first use"]
    Copy["POST, GET, DELETE /api/media/:id/playback-copy<br/>start, stream, cancel; one at a time,<br/>?lane=background at low priority"]
    CopyStatus["GET /api/media/:id/playback-copy/status<br/>state + progress, polled"]
    Delete["DELETE /api/media/:id"]
    Export["POST /api/media/:id/exports<br/>GET …/exports/:exportId/progress (stream)<br/>GET, DELETE …/exports/:exportId"]
    Startup["Startup tasks<br/>sweep + ffmpeg check"]
    Guard --> Health & Lan & Upload & Stream & Pcm & Audio & Scrub & ScrubStatus & VideoIndex & KeyframeGap & Poster & Copy & CopyStatus & Delete & Export
  end

  subgraph System["Operating system"]
    direction TB
    Ffmpeg[["ffmpeg / ffprobe"]]
    Temp[("tmp/remove-silence-{uid}/{uuid}/<br/>source, metadata.json,<br/>playback.wav (audio-only),<br/>scrub.pcm (made while loading),<br/>video-index.bin (after first reverse),<br/>poster.jpg (video, on first open),<br/>keyframe-gap.json (video, on first open),<br/>playback.mp4 (browser can't play or seek it well),<br/>exports/ (media exports)")]
  end

  UI -- "fetch" --> Guard
  Upload --> Temp
  Upload -- "probe, decode" --> Ffmpeg
  Stream --> Temp
  Audio --> Temp
  Pcm -- "decode" --> Ffmpeg
  Copy -- "transcode" --> Ffmpeg
  Copy --> Temp
  Delete --> Temp
  Export -- "cut and encode" --> Ffmpeg
  Export --> Temp
  Startup --> Temp
  Startup --> Ffmpeg

```

The server never runs a shell: every ffmpeg call passes its arguments as an array, and file paths get a `file:` prefix
so a name can't be read as a URL or option.

`pnpm dev`, `dev:lan` and `start` run `scripts/requireFfmpeg.ts` first, which stops with a pointer to
`pnpm setup:system` when ffmpeg or ffprobe is missing or older than 6: without them nothing works past the empty
state. The startup tasks still check again, for a server started some other way.

## User flow

The everyday loop: open a file, let detection mark the silences, adjust, cut, export. Every failure lands on a short
message with a way forward.

```mermaid
flowchart TD
  Start([Open the app]) --> Empty["Empty state:<br/>'Please add a media file'"]
  Empty --> Drop[Drop or choose a file]
  Drop --> Uploading[Upload streams to the server]
  Uploading --> Valid{Media with audio?}
  Valid -- No --> Reject["Short error, e.g.<br/>'That file has no audio track.'"]
  Reject --> Empty
  Valid -- Yes --> Analyze[Analyze audio and draw waveform]
  Analyze --> Marked[Silences marked on the timeline]
  Marked --> Adjust[Adjust threshold, pre head,<br/>post tail, minimum to strip]
  Adjust -- "updates live" --> Marked
  Marked --> Review[Review regions:<br/>delete marker, trim, split or add,<br/>mark a sound silent]
  Review --> Preview[Skip silences preview]
  Preview --> Review
  Review -- "every region cut out" --> ExportChoice{Export as}
  Marked -- "Open another file" --> Uploading
  Marked -- "Close file" --> Empty
  ExportChoice --> Media[Media file:<br/>same as source, MP4, MOV, WAV, MP3, Ogg]
  ExportChoice --> Nle[Editor timeline:<br/>Premiere XML, Final Cut Pro FCPXML,<br/>OpenTimelineIO for Resolve and others]
  Media --> Done([Done])
  Nle --> Done
```

## Upload pipeline

`storeUpload` is the model for the code style: named steps, each with an early return, and each step cleans up after
its own failure. Inspection also fixes the file's exact length (see "Exact lengths" under Formulas): audio-only files
are decoded once into `playback.wav`, and video is measured by its own frames. Before any of this, the browser turns
away Blackmagic RAW and RED R3D by extension (`describeVendorFormat`): ffmpeg can't decode them, so the user gets the
way forward at once instead of after a long upload.

```mermaid
sequenceDiagram
  autonumber
  participant Browser
  participant Route as POST /api/media
  participant Store as storeUpload
  participant Disk as media folder
  participant Probe as ffprobe
  Browser->>Route: raw file body (+ x-file-name)
  Route->>Route: withLocalGuard (403 if not local)
  Route->>Store: storeUpload(request)
  Store->>Store: checkRequest: declared size vs limit, body present
  Store->>Disk: saveSource: new UUID folder (0700), stream in (wx, 0600)
  Note over Store,Disk: byte counter stops at the limit and the folder is removed
  Store->>Probe: inspectSource: ffprobe, the frames shown and where the sound starts
  Note over Store,Probe: float audio is also checked for corrupt samples
  Probe-->>Store: JSON, validated with zod (video length = counted frames)
  opt audio-only
    Store->>Probe: preparePlayback: ffmpeg decodes to playback.wav
    Note over Store,Disk: length read from the WAV header, exact to the sample
  end
  alt not media, no audio, broken duration, can't decode
    Store->>Disk: remove folder
    Store-->>Route: { ok: false, error }
    Route-->>Browser: 415 / 422 + short message
  else canceled after the last byte
    Store->>Disk: remove folder
  else usable
    Store->>Disk: recordMedia: metadata.json
    Store-->>Route: { ok: true, media }
    Route-->>Browser: 201 { id, fileName, sizeBytes, info }
  end
```

Opening another file or closing the current one deletes the old upload (`DELETE /api/media/:id`); the startup sweep
catches anything a failed delete leaves.

## Detection pipeline

From raw audio to frame-accurate regions in four pure functions. The same chain runs in the end-to-end test against
generated files with known silences, matching within one frame.

```mermaid
flowchart LR
  Source[(source file)] -- "ffmpeg -map 0:a:0<br/>-ac 1 -ar 16000 -f f32le" --> Pcm["PCM samples<br/>streamed in chunks"]
  Pcm --> Levels["createLevelBuilder<br/>10 ms windows → RMS → dBFS"]
  Levels --> Fill["fillToEnd<br/>silent where the video<br/>outlasts its audio"]
  Fill --> Runs["findSilentRuns<br/>level below threshold,<br/>length ≥ minimum to strip"]
  Runs --> Snap["toFrameRegions<br/>seconds → frames, snap inward,<br/>apply post tail / pre head"]
  Snap --> Doc["replaceRegions<br/>one region per silence,<br/>added ones kept"]
  Pcm --> Peaks["createPeakBuilder<br/>min/max per 80 samples, halved per level"]
  Peaks --> Columns["getWaveformColumns<br/>one min/max per pixel column"]
  Columns --> Wave["WaveformCanvas<br/>theme colors, redraws on resize or theme change"]
```

The worker fetches the PCM itself (`streamAudio`) and folds each chunk into the levels and peaks
(`createAudioLoader`) before it reads the next, keeping only those: a 3-hour stereo file opens at about 500 MB in the
tab instead of 4 GB. A window, a peak bucket, a sample or a stereo pair split across chunks waits for the rest, so the
results match the whole buffer's exactly.

The sliders drive this chain live: `MediaWorkspace` builds the settings (`buildDetectionSettings`, frames to seconds
at the file's rate) and posts them to the worker with a request number; replies to an older request are dropped, so
a fast drag always ends on the latest settings.

A float file can hold a sample that isn't a number (NaN) or is infinite. One would make every later sample NaN inside
the high-pass filter, and NaN counts as silent; it also stops the AAC and MP3 encoders. So the upload's probe looks for
them (`findInvalidSamples`), and every read of such a file, for detection, playback or an export, silences them first
(`prepareAudioFilter`, DECISIONS #153).

Snapping is always inward (start rounds up, end rounds down), so a cut can come out a fraction of a frame short but
never eats into speech. Padding is skipped at the file's very start and end, where there's no speech to protect.

## Playback and timecode

Timecode never drifts: every length and position comes from exact counts, never a container's duration or the
browser's estimate. Audio-only files play ffmpeg's decoded WAV, so the browser plays the same samples detection and
export use.

```mermaid
flowchart LR
  Info["Upload info<br/>exact length, frame rate,<br/>start timecode"] --> Timebase["getPlaybackTimebase<br/>video rate, or 1/100 s for audio"]
  Info --> Source{"Has video?"}
  Source -- Yes --> Original["video src = /api/media/:id"]
  Source -- No --> Wav["video src = /api/media/:id/audio"]
  Original & Wav --> Element["video element"]
  Element -- "seeking, seeked, timeupdate,<br/>every frame while playing" --> Clock["useCurrentTime"]
  TapeClock["tape clock (J)<br/>TapeClockContext"] -- "while the tape plays" --> Clock
  Clock --> Format["floor to frame,<br/>add start TC"]
  Timebase --> Format
  Format --> Display["TimecodeDisplay<br/>file time"]
  Element -- "every frame while playing,<br/>with Skip silences" --> Jumps["usePlaybackJumps<br/>seek over silences"]
  Jumps --> Element
  Jumps -- "before a skip in a video" --> Standby["useStandby<br/>a second video element starts early,<br/>muted, then becomes the one on screen"]
  Standby --> Element
  Clock --> Scrubber["WaveformScrubber<br/>waveform + playhead"]
  Scrubber -- "click, drag, ←/→, Home/End" --> Seek["seekTo"]
  Seek --> Element
```

### Can this browser play it?

Some uploads load without an error yet show no picture (ProRes in Chrome), so the stage asks before playback and
watches during it. Unplayable video gets a playback copy automatically (PLAN §5); detection and export always read the
original. `useMediaPlayback` runs in `MediaLoader`, in front of the workspace: while a copy runs and then while the
scrub audio is prepared (`usePreparedAudio`), the upload's screen stays with its notice in the same place, and the
workspace opens all at once when both have ended (done or failed, so Try again, detection and export are reachable).
Both hooks poll their job with `followJob`. The viewer reads the same result through `MediaPlaybackContext`; an
element that overrules the check after opening shows the copy notice in the viewer instead.

A video the browser plays can still seek slowly: a seek decodes from the keyframe before it, and some files have one
every 10 seconds. Once the file is playable, `useDistantKeyframes` asks `/keyframe-gap` (the longest stretch between
keyframes, from the packet index, kept in `keyframe-gap.json`). Over 1.25 s, the copy starts on the background lane
(`?lane=background`): a second job queue whose ffmpeg runs at low CPU priority, so it never holds up an export. Nothing
waits for it and nothing is shown. The copy, with a keyframe each second, loads into the hidden standby player at
once, which takes over at the next skip; the player on screen switches once it's hidden or paused, so playing never
stops for it.

```mermaid
flowchart LR
  Probe["Upload info<br/>codec, profile, level,<br/>bit depth, tag"] --> Query["toDecodingQuery<br/>video/mp4; codecs=avc1.640029"]
  Query -- "no query<br/>(DNxHD, MPEG-2…)" --> Unplayable
  Query --> Ask["MediaCapabilities.decodingInfo<br/>canPlayType if missing or refused"]
  Ask -- "not supported" --> Unplayable["usePlaybackCopy<br/>POST …/playback-copy,<br/>poll …/status every 250 ms"]
  Element["video element"] -- "error, or loaded<br/>with videoWidth 0" --> Unplayable
  Unplayable -- "queued, running" --> Progress["MediaLoader keeps the upload's screen<br/>2/3 Making a playback copy…<br/>one bar from 33%"]
  Progress -- "Cancel" --> Closed["file closed,<br/>back to the drop zone"]
  Unplayable -- "failed" --> Retry["workspace opens; the viewer says<br/>The playback copy couldn’t be made.<br/>Try again"]
  Unplayable -- "done" --> Swap["useCopySource<br/>src = …/playback-copy,<br/>time and play state kept"]
  Swap --> Element
```

### The playback copy

```mermaid
flowchart LR
  Source["source<br/>(the original)"] --> Count["readShownFrames<br/>original's frames"]
  Count --> Encode["encodePlaybackCopy<br/>ffmpeg: passthrough frames<br/>at their own times, ≤1080p,<br/>sound and picture from 0,<br/>keyframe each second, AAC, +faststart"]
  Encode -- "fails (no GPU)" --> Software["libx264"]
  Encode & Software -- "frame=N" --> Progress["progress = N / frames"]
  Encode & Software --> Check{"copy's frames<br/>= original's?"}
  Check -- No --> Discard["delete the partial file"]
  Check -- Yes --> Keep["rename to playback.mp4"]
```

ffmpeg encodes on a clock of the rate a file claims, so passthrough alone moved each frame of a variable rate to its
nearest tick, up to 18 ms on a phone's video and 100 ms on a 5 fps recording. The copy's clock is 1/120000 s instead
(`-enc_time_base`), which holds the standard rates and WebM's milliseconds exactly.

The encoder order is VideoToolbox on macOS or NVENC elsewhere, then libx264. ffmpeg carries the start timecode
over. Detection and exports never read the copy. Copies and exports run ffmpeg through `runFfmpegJob`, which passes
its `-progress` output on and kills it when the job's signal fires.

`POST /api/media/:id/playback-copy` queues the copy, or joins the one under way in either lane (`startInLane`). The main
lane (`jobQueue`) runs copies the browser needs, scrub audio and exports, one at a time in order; the background lane
runs copies that only make seeking quicker, one at a time beside it. Every other ffmpeg and ffprobe run (`runTool`,
`streamTool`) waits for a slot in the server's process cap, half the cores and at least 2 (`processLimit`).
The page polls `…/playback-copy/status` for `{ state, progress }` (`none`, `queued`, `running`, `done`, `failed`,
`canceled`), and `DELETE` cancels. A `playback.mp4` on disk always reads as `done`. The copy lives in the upload's
folder, so deleting the upload and the stale-file sweep remove it too; deleting the upload cancels its copy first.

### Reverse playback (the tape)

J hands playback from the media element to the tape, an AudioWorklet that reads 48 kHz scrub audio backward
(`REVERSE_PLAYBACK.md`). K, L, Space or Play hand it back at the frame where the tape stopped.

The scrub tape and the reverse tape share one audio context, unlocked on the page's first tap, click or key
(`useAudioUnlock`): iOS Safari starts Web Audio only inside a finished tap, and a scrub begins on `pointerdown`,
which iOS doesn't count. Sharing a context means one worklet scope, so each tape processor keeps its own state.
AudioWorklet needs a secure page, so on a phone this works over LAN mode's HTTPS.

```mermaid
flowchart LR
  J["J"] --> Reverse["useReversePlayback<br/>pause element, start at the<br/>frame's middle sample"]
  Reverse --> Tape["createTape<br/>open graph on first use"]
  Tape --> Loader["createChunkLoader<br/>planChunks around the tape"]
  Loader -- "GET /api/media/:id/scrub<br/>byte ranges" --> Server["scrub.pcm<br/>decoded while the file loads"]
  Loader -- "load / drop chunks" --> Worklet["tape worklet<br/>handleTapeMessage, advanceTape"]
  Tape -- "play / stop" --> Worklet
  Worklet -- "held, position, stopped" --> Tape
  Stop["K, L, Space, Play"] --> Reverse
  Drag["drag ruler or stage<br/>(Scrub audio on)"] --> Scrub["useScrubAudio<br/>a second tape chasing<br/>the pointer, ±16×"]
  Steps["← / → frame steps<br/>(Scrub audio on)"] -- "one frame, at 1×" --> Scrub
  Scrub --> Worklet
  Tape -- "stopped at sample" --> Settle["seek element to that<br/>frame's middle"]
  Tape -- "play, position reports" --> Clock["tape clock<br/>extrapolated each frame"]
  Clock --> Displays["timecode, playheads,<br/>silence stepper"]
  Clock -- "while J plays" --> Jumps["useReverseJumps<br/>jump back over silences,<br/>with Skip silences"]
  Jumps --> Tape
  Clock --> Chooser{"useReverseVideo<br/>WebCodecs can decode<br/>this file?"}
  Chooser -- "yes" --> Decoded["useDecodedVideo<br/>runs decoded forward,<br/>drawn backward on ReverseCanvas"]
  Decoded -- "packets by byte range" --> Index["/api/media/:id/video-index<br/>+ /api/media/:id"]
  Chooser -- "no, or a decode failed" --> Stepped["useSteppedVideo<br/>seek the element,<br/>skip while seeking"]
```

The tape clock anchors on each position report (about 30 a second) and moves at the tape's rate in between,
showing the middle of the tape's current frame. At a handback it holds the stopped frame until the element's seek
lands, so the time never flashes back.

Only the timecode and the scrubber re-render each frame. Seeks aim at the middle of a frame (`TIMELINE.md` §15 and
§11).

## Timeline rendering

The waveform's canvas, a little wider than the screen, draws only the frames in view, inside the zoomed scroll layer
under the regions and playhead. The ruler has its own canvas. The walkthrough (units, layers, clock, zoom math, editing,
reading order) is in `TIMELINE.md`.

```mermaid
flowchart LR
  Peaks["Peak pyramid<br/>from the worker"] --> Columns["getColumnSpan + getWaveformColumns<br/>visible pixel columns on a source grid"]
  Columns --> Canvas["TimelineCanvas<br/>waveform shape, paler in silences"]
  Ticks["getRulerTicks<br/>whole frames or TC seconds,<br/>labels ≥ 96 px apart"] --> RulerCanvas["RulerCanvas<br/>ticks and labels"]
  Scroll["Scroll layer<br/>zoom × viewport wide"] -- "scrollLeft, width" --> View["getTimelineView<br/>first and last frame in view"]
  View --> Columns
  View --> Ticks
  Input["Zoom buttons, Ctrl+wheel,<br/>trackpad or touch pinch"] --> Zoom["useTimelineZoom<br/>getZoomedScroll keeps the anchor"]
  Zoom --> Scroll
  Ranges["Detection ranges"] --> Doc["Timeline document<br/>replaceRegions"]
  Doc --> Regions["RegionOverlay buttons<br/>select, Tab, Esc"]
  Ruler["Ruler click or drag"] --> Seek["seekTo"]
```

## Theme

```mermaid
flowchart LR
  Data["themes.ts<br/>typed tokens"] --> Css["buildThemeCss<br/>CSS per theme and mode"]
  Script["Inline script in the page head<br/>before first paint"] -- "localStorage" --> Html["html element: data-theme,<br/>data-appearance, .dark/.light"]
  Html -- "MutationObserver" --> Hook["useTheme<br/>useSyncExternalStore"]
  Hook --> Menu["Settings menu, header toggle"]
  Menu -- "setThemeId, setAppearance" --> Html
  Menu -- "save" --> Store[("localStorage")]
```

The DOM is the single source: the script, the menu and the toggle can't disagree, and there's no hydration mismatch.

## Undo and redo

History holds whole snapshots: the edit document (regions, added ranges), the detection settings, and the settings those
regions were detected with. Detection runs only when the last two differ, so undo (which restores both) never
re-detects over edited regions. Settings changes less than 600 ms apart are one gesture and one step; a detection
result updates the present step instead of adding one. Unchanged parts are shared between snapshots. Playhead, zoom
and selection are view state and never enter history.

```mermaid
flowchart TD
  Action([User edits: delete marker, trim,<br/>split or add, mark silent, slider change]) --> Gesture{Still dragging?}
  Gesture -- Yes --> Draft[Render a live draft.<br/>Nothing is recorded.]
  Draft --> Gesture
  Gesture -- "No: pointer up, Enter or blur" --> Reduce["timelineReducer(present, action)"]
  Reduce --> Same{Returned the same object?}
  Same -- "Yes: nothing changed" --> NoEntry[No history entry, no re-render]
  Same -- No --> Commit["commit:<br/>past ← past + present<br/>present ← next<br/>future ← empty"]
  Commit --> Cap{"past longer than 200?"}
  Cap -- Yes --> Trim[Drop the oldest snapshot]
  Cap -- No --> Saved([Recorded])
  Trim --> Saved

  Undo([Undo]) --> HasPast{past empty?}
  HasPast -- Yes --> UndoNoop[Same history returned]
  HasPast -- No --> UndoMove["present ← last of past<br/>future ← old present + future"]

  Redo([Redo]) --> HasFuture{future empty?}
  HasFuture -- Yes --> RedoNoop[Same history returned]
  HasFuture -- No --> RedoMove["present ← first of future<br/>past ← past + old present"]
```

What the three stacks look like:

```mermaid
flowchart LR
  subgraph S1["After edits A, B, C"]
    direction LR
    p1["past: [start, A, B]"] --- c1(["present: C"]) --- f1["future: []"]
  end
  subgraph S2["After undo twice"]
    direction LR
    p2["past: [start]"] --- c2(["present: A"]) --- f2["future: [B, C]"]
  end
  subgraph S3["After new edit D"]
    direction LR
    p3["past: [start, A]"] --- c3(["present: D"]) --- f3["future: [] (B, C dropped)"]
  end
  S1 --> S2 --> S3
```

## Region lifecycle

Every region is a silence to remove. Nothing is cut on the timeline: every export cuts every region out (DECISIONS
#146).

```mermaid
stateDiagram-v2
  [*] --> Remove: detected
  [*] --> Remove: added (B over sound) or marked silent
  Remove --> Remove: trim edge (stops at neighbors)
  Remove --> Remove: split (B), join at a split (B)
  Remove --> [*]: delete marker (audio stays)
  note right of Remove
    Added and marked regions survive
    a slider change; detected ones
    are found again.
  end note
```

## Shortcut resolution

Saved shortcut changes are untrusted input: they're checked on load, and anything broken falls back to the default
rather than failing.

```mermaid
flowchart TD
  Saved[(Saved overrides)] --> Read[readOverrides]
  Read --> Each{For each action}
  Each --> Valid{"Array of at most 2 combos,<br/>each well formed,<br/>none reserved?"}
  Valid -- No --> Ignore[Ignore it, keep the default]
  Valid -- Yes --> Taken{Combo already taken<br/>by an earlier override?}
  Taken -- Yes --> Ignore
  Taken -- No --> Claim[Claim the combos]
  Claim --> Defaults
  Ignore --> Defaults["claimDefaults: every action without an override<br/>gets its default combos, minus any already claimed"]
  Defaults --> Platform["Mod → Ctrl on Linux and Windows, ⌘ on macOS"]
  Platform --> Keymap([Final keymap: no combo bound twice])
```

A key press reaches the keymap through `useShortcuts`, one window listener per part of the app:

```mermaid
flowchart LR
  Press[keydown] --> Typing{"Typing in a field, a slider's own key,<br/>or Space / Enter on a button?"}
  Typing -- Yes --> Leave[Leave it to the browser]
  Typing -- No --> Editor{"Shortcut editor open?"}
  Editor -- Yes --> Leave
  Editor -- No --> Find["comboFromPress → findAction on readKeymap()<br/>(saved changes over the defaults;<br/>Alt + a binding = same action ×10)"]
  Find --> Workspace["useWorkspaceShortcuts<br/>play, step, seek, silences, skip, undo, open"]
  Find --> TimelineKeys["useTimelineShortcuts<br/>delete, split or add, nudges, zoom"]
  Find --> EditorKey["useShortcutEditor<br/>? opens the shortcut editor"]
  Workspace & TimelineKeys & EditorKey -- handled --> Prevent[preventDefault]
```

## Localhost guard

Every API route is wrapped in `withLocalGuard`, and a unit test fails if any route forgets it. It's a wrapper rather
than `proxy.ts` because Next 16's proxy buffers request bodies in memory, which would break large uploads.

**LAN mode** (opt-in, `pnpm dev:lan`) binds the dev server to the computer's network address only, never every
interface, serves HTTPS with a certificate for that address from the user's mkcert, and prints
`https://<address>/api/lan?lanToken=<token>` with a fresh 192-bit token each run. Opening it stores the token in an
HttpOnly, Secure, SameSite=Strict cookie. The guard then also accepts requests to that exact address,
from that origin, carrying the token (compared in constant time). A token in the link is checked before the cookie,
so a new run's link replaces the old cookie instead of being refused. Without the script the server stays local-only.

```mermaid
flowchart LR
  Req([Request]) --> Host{"Host is localhost,<br/>127.0.0.1 or [::1]?"}
  Host -- No --> F1["403 'forbidden'<br/>(blocks DNS rebinding)"]
  Host -- Yes --> Site{Sec-Fetch-Site<br/>is cross-site?}
  Site -- Yes --> F2[403]
  Site -- No --> Origin{Origin absent, or<br/>same local host and port?}
  Origin -- No --> F3[403]
  Origin -- Yes --> Run[Run the handler]
  Run --> Threw{Threw an error?}
  Threw -- Yes --> E500["Log details on the server,<br/>500 'Something went wrong.'"]
  Threw -- No --> Ok([Response])
```

---

## Formulas

The math behind the parts that are easy to read past in code. Each one names the file it lives in.

### Loudness of a window (RMS and dBFS)

`lib/detect/computeWindowLevels.ts` · `computeWindowLevels`

$$
\mathrm{RMS} = \sqrt{\frac{1}{N}\sum_{i=1}^{N} x_i^{2}}
\qquad
L = \max\left(20\log_{10}\mathrm{RMS},\ -120\right)
$$

The mix first passes an 80 Hz high-pass filter (DECISIONS #128), so rumble and hum below speech don't count.

Samples $x$ are floats from −1 to 1. Each window is $N = \mathrm{round}(16000 \times 0.01) = 160$ samples, so one level
per 10 ms. Digital silence (RMS 0) would be $-\infty$, so it's floored at −120 dB.

> A square wave at ±0.5 has RMS 0.5, so $L = 20\log_{10}0.5 \approx -6.02$ dBFS. Full scale (±1) is 0 dBFS.

### Silent windows and minimum to strip

`lib/detect/findSilentRuns.ts` · `findSilentRuns`

$$
\text{window } k \text{ is silent} \iff L_k < T
\qquad
m_{\min} = \max\left(1,\ \left\lceil \frac{t_{\min}}{w} - \varepsilon \right\rceil\right)
$$

$T$ is the threshold in dB; a level exactly at it counts as sound. A run of silent windows is kept only if it spans at
least $m_{\min}$ windows, where $t_{\min}$ is "Minimum to strip" in seconds and $w = 0.01$ s. The tiny
$\varepsilon = 10^{-6}$ stops float error ($0.24 / 0.01 = 23.9999\ldots$) from rounding up to 25.

> Minimum to strip 12 frames at 25 fps = 0.48 s → $m_{\min} = 48$ windows. The fixture's 0.4 s pause (40 windows) is
> ignored.

A video can run on after its audio ends. `detectSilence` fills the levels with silence up to the last frame first
(`fillToEnd`), so the rest joins a silence that reaches the audio's end, or becomes one of its own.

> 746 frames at 25 fps last 29.84 s → 2,984 windows. Audio of 27.03 s has 2,703, so 281 silent ones are added.

### Seconds to frames, snapped inward

`lib/detect/toFrameRegions.ts` · `toFrameRange`

```math
\mathit{fps} = \frac{\mathit{numerator}}{\mathit{denominator}}
\qquad
a = \max\left(\left\lceil s \cdot \mathit{fps} - \varepsilon \right\rceil,\ 0\right)
\qquad
b = \min\left(\left\lfloor e \cdot \mathit{fps} + \varepsilon \right\rfloor,\ F\right)
```

```math
f_{\text{start}} = \begin{cases} 0 & a = 0 \\ a + \mathit{postTail} & a > 0 \end{cases}
\qquad
f_{\text{end}} = \begin{cases} F & b = F \\ b - \mathit{preHead} & b < F \end{cases}
```

A silent run from $s$ to $e$ seconds snaps inward to frames $a$ and $b$; $F$ is the file's frame count. Post tail is
skipped for a silence that starts the file, and pre head for one that ends it. The region is dropped unless
$f_{\text{end}} > f_{\text{start}}$.
Rates stay exact fractions (23.976 is 24000/1001), so long files never drift.

> At 25 fps, silence 1.00–3.00 s with pre head 3 and post tail 5 → frames $25 + 5 = 30$ to $75 - 3 = 72$.

### Non-drop-frame timecode

`lib/timecode/timecodeToFrames.ts` · `countLabels`; `lib/timecode/framesToTimecode.ts` · `splitFrames`

$$
\mathit{tb} = \mathrm{round}(\mathit{fps})
\qquad
n = (3600h + 60m + s)\cdot \mathit{tb} + f
$$

The timebase $\mathit{tb}$ is the whole-number rate used for counting: 24 for 23.976, 30 for 29.97. Going the other
way, frames wrap every 24 hours, then split into `HH:MM:SS:FF` by division and remainder.

> 23.976 fps: one hour of labels is $3600 \times 24 = 86{,}400$ frames, shown as `01:00:00:00`.

### Why drop-frame exists

$$
3600 \cdot \frac{30000}{1001} \approx 107{,}892 \text{ real frames per hour}
\quad\text{vs}\quad
3600 \cdot 30 = 108{,}000 \text{ labels}
$$

Counting 29.97 fps video at 30 labels per second runs 108 labels ahead of the clock every hour, about 3.6 s.
Drop-frame skips exactly 108 labels per hour (2 per minute, except every tenth minute: $2 \times 54$) so the timecode
matches wall-clock time. No video frames are dropped, only label numbers.

### Drop-frame: frame number to label

`lib/timecode/framesToTimecode.ts` · `addDroppedLabels`, `countDroppedBefore`

$$
d = \frac{\mathit{tb}}{15}
\qquad
F_1 = 60\,\mathit{tb} - d
\qquad
F_{10} = 600\,\mathit{tb} - 9d
$$

$$
\mathit{label} = n + d\left(9\left\lfloor \frac{n}{F_{10}} \right\rfloor
+ \left\lfloor \frac{r - d}{F_1} \right\rfloor\right),
\qquad r = n \bmod F_{10}
$$

$d$ is labels dropped per minute (2 at 29.97, 4 at 59.94). $F_1$ and $F_{10}$ are real frames in one minute and in ten
minutes. The second term only applies when $r > d$. The label is then split like non-drop timecode and shown with a
`;`.

> 29.97: frame 1800 → $1800 + 2(0 + 1) = 1802$ → `00:01:00;02`. Frame 17,982 → 18,000 → `00:10:00;00`. Verified against
> every frame of a 24-hour day (2,589,408 frames).

### Drop-frame: label back to frame number

`lib/timecode/timecodeToFrames.ts` · `countDroppedLabels`, `dropFrameToFrames`

$$
M = 60h + m
\qquad
n = \mathit{label} - d\left(M - \left\lfloor \frac{M}{10} \right\rfloor\right)
$$

Every minute except each tenth drops $d$ labels. Labels that drop-frame never uses (seconds 00, frames below $d$,
minute not divisible by 10) are rejected as invalid.

> `00:01:00;02` at 29.97 → label 1802, $M = 1$ → $1802 - 2(1 - 0) = 1800$. `00:01:00;00` is rejected.

### Variable frame rate

`lib/media/probe/readFrameRates.ts` · `readFrameRates`; `lib/media/probe/measureFrames.ts` · `measureFrames`

With $t_n$ the time frame $n$ of $N$ is shown:

$$
\text{steady at } \mathit{fps} \iff \left|(t_n - t_0) \cdot \mathit{fps} - n\right| < 0.5 \text{ for every } n
\qquad
\mathit{fps}_{\text{average}} = \frac{N - 1}{t_{N-1} - t_0}
$$

ffprobe reports a stream rate and an average rate. The first of the two that the frames keep to is the rate. When they
keep to neither, the rate is variable, and their measured average is used for timecode and exports. A claim alone isn't
enough: an MKV states one rate however much it varies, and a browser's recording can state 1000. Phone footage that
claims 120/1 but is steady at 30000/1001 reads as 30000/1001. A file with no frame times (AVI) is variable when its two
claims differ by more than 0.01 fps.

A measured average under 23.9 fps becomes 60: a screen recording stores a frame only when the picture changes, and at
5 fps every cut would land on a 0.2 s step. The length is the frames' own, $N / \mathit{fps}_{\text{average}}$, in whole
frames of the rate used.

> 900 frames at 30 fps, then 720 at 24, in an MKV claiming 27.0075: frame 900 is shown at 30 s, where frame 810 would
> be, so it's variable at 27.002 fps.

Frame $n$ is at $n / \mathit{fps}_{\text{average}}$ only when the rate is steady: one minute at 30 fps and then 24 puts
frames up to 3.3 s from there. So a video export of a variable-rate file evens the picture out to the average first
(`fps=numerator/denominator` before `segment`), repeating or dropping frames, and its cuts fall where the sound's do
(DECISIONS #135).

Editor timelines can't use the average: editors play only the standard rates, and Resolve plays a 27.01 fps timeline at
24, slowing the speech. `toSteadyEdit` counts the edit again at a standard rate, each edge on the nearest frame:
`toSteadyRate` picks the rate the file claims, or the standard one closest to the average when that isn't standard.

### Kept ranges

`lib/timeline/computeKeptRanges.ts` · `computeKeptRanges`

$$
\mathit{Kept} = [0, F) \setminus \bigcup_{r \,\in\, \text{remove}} [r_{\text{start}}, r_{\text{end}})
$$

The parts to keep are the whole file minus every region, walked in order: keep each gap before a
region, then whatever is left after the last one. New length $= \sum (\mathit{end} - \mathit{start})$ over kept ranges.

> 1000 frames, remove 0–50, 400–450, 600–700, 950–1000 → keep 50–400, 450–600, 700–950 (650 frames).

### Trimming an edge

`lib/timeline/trimRegion.ts` · `findLimits`, `moveEdge`; `lib/timeline/edits/editRegion.ts` · `joinAtMovedEdge`

$$
\mathit{start}' = \mathrm{clamp}\left(\mathrm{round}(x),\ p,\ \mathit{end} - 1\right)
\qquad
\mathit{end}' = \mathrm{clamp}\left(\mathrm{round}(x),\ \mathit{start} + 1,\ q\right)
$$

$p$ is where the region before ends (0 without one) and $q$ is where the next one starts (the file's end, $F$, without
one), so a region keeps at least one frame, stays inside the file and never overlaps a neighbor. When the moved edge
ends up touching a neighbor, the two join, and the dragged region keeps its id.

### Exact lengths

Audio (from the decoded WAV): $\text{seconds} = \dfrac{\text{data bytes}}{\text{bytes per second}}$, so 396,900
mono 16-bit samples at 44.1 kHz is exactly 9.000 s. Video (from counted frames): $\text{seconds} =
\text{frames} \times \dfrac{\text{denominator}}{\text{numerator}}$, so 272 frames at 25 fps is exactly 10.880 s.
Frames a trim hides (flagged D, discard) aren't counted.

The first frame is time zero. Sound that starts $d$ seconds after it is shifted by $\mathrm{round}(d \times \text{sample
rate})$ samples: silence is added in front, or with $d < 0$ that many samples are dropped (`prepareAudioFilter`).

> The MP3 behind this rule claims 9.038 s in its container; the extra 38 ms is encoder padding, not audio.

### Cutting a media export

A media export keeps the kept ranges $[s_i, e_i)$ in frames. Video is cut at those frames; audio at each
edge's first sample, $\text{sample}(f) = \left\lceil \dfrac{f \times \text{sample rate} \times
\text{denominator}}{\text{numerator}} \right\rceil$, in whole numbers. At 29.97 fps and 48 kHz a frame is 1,601.6
samples, so frame 163 starts at sample 261,061. Every edge is placed from the file's start, so rounding never adds
up: the export has exactly $\sum (e_i - s_i)$ frames and the matching samples.

```mermaid
flowchart LR
  Source["[0:v:0], [0:a:0]"] --> Split["segment=frames / asegment=samples<br/>pieces in order, alternating<br/>kept and removed"]
  Split -- removed --> Sink["nullsink / anullsink"]
  Split -- kept --> Restart["setpts / asetpts = PTS − STARTPTS"]
  Restart --> Concat["concat, video and audio separately"]
  Concat --> Encode["encoders for the format,<br/>-fps_mode passthrough, -timecode,<br/>-movie_timescale = lcm(numerator, sample rate),<br/>or the sample rate past 2³¹ − 1"]
```

With **Fade audio at cuts** (#4, on by default) each join becomes a 4-frame constant-gain crossfade centered on
the cut: the two frames before the cut's incoming side and the two after its outgoing side are borrowed from the removed
audio, both sides cover the same samples, and each edge is still a frame's first sample, so the export keeps exactly
the same length (`planCrossfades`). The audio is split three ways, into the bodies between blends, the outgoing ends
and the incoming starts, so each copy is still cut in order by one `asegment`; each blend is `afade` out plus `afade`
in, summed by `amix=normalize=0` and stamped again by sample count (`asetpts=N/SR/TB`), and one `concat` joins bodies
and blends. Off, the graph is exactly the one above.

Four traps, each pinned by a test: one `concat` for both streams pads audio to its guess of each video piece's
length; pieces that keep their timestamps leave the removed time as a gap; MP4 states AAC's trimmed length on a
1/1000 s clock (5 samples short) unless the movie timescale is set; and `split` + `trim` per clip would hold decoded
frames in memory until later clips are reached.

### Media export jobs

`POST /api/media/:id/exports` with `{ format, kept, fades }` (checked by a schema, ranges tidied) queues an
export on the job queue and answers its id. The page then reads `…/exports/:exportId/progress`, a stream of
`{ state, progress }` lines every quarter second, which the page reads by whole lines (a network read can end
mid-line); if that connection drops
(tab closed, reload, the file closed or switched) while the export is queued or running, the job is
canceled and ffmpeg killed. Progress is ffmpeg's `out_time_us` over the kept length, so audio-only exports report too.
The filter graph goes in a file beside the export, since a long edit's graph can pass Linux's 128 KB limit for one
argument (`-filter_complex_script` on ffmpeg 6, `-/filter_complex` from 7). A finished export is
`exports/<id>.<ext>` in the upload's folder with a small record of its download name; `GET …/exports/:exportId`
streams it as an attachment, and deleting the upload or the stale-file sweep removes it. Every job id starts with its
upload's id, so deleting the upload also cancels its copy and exports and frees their queue entries, and an export
can only be canceled through its own upload's URL. In the page, `ExportMenu`
sends the kept source ranges; `useMediaExport` shows the progress in the Export button's place, saves the
file when it's done, and Cancel drops the stream.

### Editor exports

Editor exports are text, so the page writes them itself; nothing goes to the server. `toNleTimeline` describes the edit
once: the original file's name, frame rate, drop-frame flag and start timecode, and each kept clip's source in, source
out and record position in frames, back to back. The timeline starts at the file's own start timecode. An audio file has
no frame rate, so it goes on the editor rate chosen in the menu (29.97 by default; `toAudioFrames`): each kept clip's
hundredths become frames rounded outward, $f = h \times \text{numerator} / (100 \times \text{denominator})$, floored at
the start and rounded up at the end, so no word is clipped. A Broadcast Wave file's time reference (samples since
midnight) sets the start, on the nearest frame, so recorder audio lines up with camera footage; otherwise the timeline
starts at zero. With Fade audio at cuts on, it also lists a 4-frame crossfade centered on each cut where two clips of 5
frames or more meet over a removed part; splits keep hard edges. Final Cut writes each as its own Audio Crossfade
transition in a lane holding only the sound, under the picture's plain cuts, since a transition in the main spine would
dissolve the picture too; an audio file's crossfades sit in the main spine. OpenTimelineIO puts a `Transition.1` between
two audio clips, as Resolve writes its own, its two offsets each half the length; the clips and the picture are
unchanged. Its `AAF` metadata names the standard mono audio dissolve, which Avid requires (DECISIONS #152) and Resolve
accepts. Premiere's XML puts a constant-gain `transitionitem` between two audio clips; their edges at it are `-1`,
their in or out reaches half the fade under it, and each link's `clipindex` counts the transitions before the clip. Each
writer is a pure function from that description to a file: `writeFcp7Xml` (Premiere, xmeml 4, built as an element tree
that `toXml` serializes and escapes) and `writeFcpxml` (Final Cut Pro, at version 1.11: an asset for the file and a
spine of clips, every time an exact fraction such as `50050/30000s`) and `writeOtio` (Other editors, which Resolve
opens, as JSON, a track of clips in order). The browser never sees the original's folder, so XML, FCPXML and OTIO
point at the bare file name (percent-encoded, except in OTIO, where Resolve would look for the encoded name on disk): a
timeline saved beside the original links on import (checked in Premiere, Final Cut and, for OTIO, Resolve). Resolve
needs an absolute path in XML and FCPXML, so it gets OTIO (DECISIONS #137, #144). OTIO can't say drop-frame, so Resolve
reads a start frame as non-drop; `writeOtio` writes the frame it reads as the file's own start timecode (108,000 for
107,892, which is `01:00:00;00`). A rate within 0.001 fps of a standard one (2997/100) is written as that rate
(30000/1001) by `toEditorRate`, without changing any frame count. Final Cut also gets a named format
(`FFVideoFormat1080p2997`, `findFormatName`), and Premiere's XML always has a video section and links each clip's
pieces.

### Seeking with byte ranges

`lib/media/parseByteRange.ts` · `parseByteRange`

$$
\texttt{bytes=a-b} \to [a,\ \min(b, S - 1)]
\qquad
\texttt{bytes=-k} \to [\max(S - k, 0),\ S - 1]
\qquad
\text{length} = \mathit{end} - \mathit{start} + 1
$$

$S$ is the file size. A start past the end, an empty range or several ranges answer 416 with
`Content-Range: bytes */S`.

---

## Key numbers

| Quantity | Value | Where it comes from |
|---|---|---|
| Analysis sample rate | 16,000 Hz mono | Plenty for speech; keeps data small |
| Analysis data per hour | ≈ 230 MB, streamed | 4 bytes × 16,000 × 3,600, never held whole |
| Loudness windows per hour | 360,000 | One per 10 ms (160 samples) |
| Silence floor | −120 dBFS | Stands in for −∞ on digital silence |
| Drop-frame day at 29.97 | 2,589,408 frames | Checked frame by frame in tests |
| Labels dropped per hour (29.97) | 108 | 2 per minute, except every tenth |
| Undo history | 200 steps | Oldest dropped first |
| Upload limit | 64 GiB | Default; set with `MAX_UPLOAD_BYTES` |
| Startup sweep age | 24 hours | Untouched media folders only |
| Shortcuts per action | 2 | e.g. Redo: Ctrl+Shift+Z and Ctrl+Y |
| Audio-only timecode | 100 per second | Same step audio edges snap to |
| Playback WAV size | ≈ 10.6 MB per minute | Stereo 16-bit 44.1 kHz: 176,400 bytes per second |
| Probe timeouts | 2 minutes for the details, 5 for the packet index, 10 for counts and decodes | Counting packets reads the whole file |
| Waveform peak base | 80 samples | 5 ms at 16 kHz; each coarser level halves it |
| Maximum timeline zoom | 24 px per frame, 16 million px in all | Zooming further shows no more detail; Firefox stops scrolling past about 17.9 million |
| Ruler label spacing | ≥ 96 px | Room for one `HH:MM:SS:FF` label |
