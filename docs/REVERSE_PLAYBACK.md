# Reverse playback and scrub audio

How to play audio backward, at shuttle speeds, and under a dragged playhead in a browser, with the position exact
to the sample. The first part is general and can be read on its own; the last part maps it onto this app.

*Status: built (DECISIONS #31, #44, #51), with WebCodecs reverse video and stepping as its fallback.*

## 1. Why the media element can't do it

`<video>` and `<audio>` play forward. `playbackRate` below zero is honored only by Safari; Chrome and Firefox ignore
it or throw. Above 4× Chrome mutes the sound. Scrubbing by setting `currentTime` on every pointer move gives a
stutter of tiny restarts, each with a click, and never runs backward.

So the element keeps doing what it's good at, forward playback at 1×, and everything else (reverse, fast shuttle,
scrubbing) is rendered by our own code in the Web Audio API, from decoded samples we control.

## 2. The audio graph

```mermaid
flowchart LR
  Chunks["PCM chunks<br/>(fetched around the playhead)"] -->|port.postMessage, transferred| Tape
  Tape["AudioWorkletNode: tape<br/>reads samples at any rate, either direction"] --> TapeGain[GainNode<br/>fade in/out]
  Element["video element<br/>createMediaElementSource"] --> ElementGain[GainNode<br/>fade in/out]
  TapeGain --> Out[(destination)]
  ElementGain --> Out
```

- **One `AudioContext`**, created on the first user gesture (browsers require it) and resumed on every play.
- **The element's sound goes through the context too** (`createMediaElementSource`), so both sources can be faded.
  A 5 ms gain ramp on each side of a handover removes the click of switching mid-waveform.
- **The tape** is an `AudioWorkletProcessor`: it runs on the audio thread, 128 samples at a time, so a busy page can't
  make it stutter.

## 3. The tape: reading samples at any speed

The tape holds a position in source samples (a float: whole samples plus a fraction) and a rate (samples of source
per sample of output; `1` is normal, `-1` reverse, `2` double speed, `0` stopped). For every output sample:

```ts
const readSample = (chunk: Float32Array, position: number) => {
  const index = Math.floor(position);
  const fraction = position - index;
  const here = chunk[index] ?? 0;
  const next = chunk[index + 1] ?? here;
  return here + (next - here) * fraction;
};

// In process(): one block of 128 output samples.
for (let i = 0; i < output.length; i += 1) {
  output[i] = readSample(samples, position - chunkStart);
  position += rate * (sourceRate / contextRate);
}
```

- **Linear interpolation** between neighboring samples keeps fractional rates smooth. It slightly dulls very high
  frequencies; a 4-point Hermite curve is the upgrade if anyone hears it. Speech sounds clean with linear.
- **Reverse is just a negative rate.** The same loop walks backward, so reversed audio is the real samples in
  reverse order, not a trick.
- **A missing chunk plays silence** and the tape reports "starved", so the loader fetches faster; it never blocks the
  audio thread.

## 4. Feeding the tape: chunks around the playhead

A two-hour stereo file at 48 kHz is 2.7 GB as floats, too much to hold. The tape only ever needs the next few
seconds in the direction it's moving:

- **Chunks of 2 s** (96,000 frames) are fetched by sample range. Ahead of the playhead in the playing direction the
  loader keeps 3 chunks; behind it 1. At most 10 are held (about 7.7 MB for stereo), the farthest dropped first.
- **Chunks are transferred**, not copied, into the worklet (`postMessage(buffer, [buffer])`).
- **Sample-exact addressing.** The server decodes the file's audio once into raw 48 kHz 16-bit stereo samples with
  no header and serves byte ranges of them: sample *n* is at byte *n* × 4. No header to skip and no time-based
  seeking, so a chunk starts exactly where it says it does. Mono is doubled and surround folded down, so the browser
  never needs a channel count (two hours take about 1.4 GB on disk, removed with the upload). (ffmpeg's `-ss` seeks to the nearest packet, which can be several ms off.)

## 5. Scrubbing: snippets, as in DaVinci Resolve

Dragging the playhead plays the audio under it in snippets, matching Resolve (measured from a screen recording of
Resolve scrubbing speech):

- **Normal speed and pitch, whatever the drag speed.** Even when the playhead jumps tens of seconds per moment,
  every snippet is ordinary-pitch audio; only J and L change speed.
- **Snippets of about 200 ms, back to back.** While the pointer moves, a snippet plays from the playhead; when it
  ends, the next one starts from wherever the playhead is now. Short enough to follow the hand, long enough to
  hear words (one 40 ms frame is too short to recognize).
- **In the drag's direction.** Dragging backward plays each snippet reversed, like a short burst of J.
- **Silence when the hand pauses.** The current snippet finishes, then nothing plays until the pointer moves again.
- **Clean joins.** Between snippets the tape fades out over 5 ms, jumps, and fades back in, so cuts don't click.
- **The playhead and picture follow the pointer itself**; the snippets are audio only, on a tape of their own.

The snippet length is one constant (`snippetMilliseconds`) so it can be tuned by ear.

## 6. Handover between the element and the tape

| Input | Who plays | Rate |
|---|---|---|
| Space, L once | `<video>` | 1× |
| L again (each press) | `<video>` (`playbackRate`, pitch kept by the browser; with Tape-style pitch, `preservesPitch = false`) | 1.25×, 1.5×, 1.75×, 2×, 3×, 4× |
| J once, then again | tape | −1×, then −1.25×, −1.5×, −1.75×, −2×, −3×, −4×; faster than 1× at normal pitch through grains (§13), or raised like tape with Tape-style pitch |
| Dragging the playhead or ruler (Scrub audio on) | a second tape | ±1× snippets (§5) |
| K, or releasing the drag | stops; the position is kept | 0 |

Every switch happens at one position, in whole samples: the element pauses, the tape starts at the frame-middle
sample of the element's frame (fade in 5 ms), and on the way back the element seeks to the frame-middle time of the
tape's frame (fade the tape out 5 ms). The frame-middle seek is the same rule the rest of the app uses, so the
timecode never jumps by a frame at a handover.

## 7. Reverse video

The tape plays the sound; the picture has to follow. A media element can only seek, and seeking backward in
long-GOP video (most phone and camera H.264) decodes from the last keyframe every time, so stepping it backward is
choppy. **WebCodecs** decodes frames ourselves, so reverse is smooth at any speed. Where WebCodecs can't be used, the
app falls back to stepping the element.

### 7a. WebCodecs (the main path)

```mermaid
flowchart LR
  Index["Packet index<br/>(server, ffprobe)"] --> Plan["Plan a run<br/>keyframe … current frame"]
  Plan -->|one byte-range fetch| Bytes["Encoded packets<br/>from the original file"]
  Bytes --> Decoder["VideoDecoder<br/>decodes forward"]
  Decoder -->|scaled to the stage, then closed| Bitmaps["ImageBitmaps<br/>held for the run"]
  Bitmaps -->|drawn newest first| Canvas["Canvas over the video"]
```

- **Packets without a demuxer library.** WebCodecs decodes encoded packets but can't read a container. The server
  already probes every file with ffprobe; it also lists each video packet's presentation time, keyframe flag, byte
  position and size (`-show_entries packet=pts,flags,pos,size`), plus the codec string and its configuration bytes
  (`avcC` for H.264). The browser then fetches packets straight from the original file by byte range. This works for
  MP4, MOV, MKV and WebM alike, and needs no new dependency.
- **The index is binary and cached**: four typed arrays (time, flags, position, size) next to the upload, about 2.6 MB
  for two hours at 30 fps, sent once per file.
- **A run** is the packets from the keyframe at or before the current frame up to the current frame. They usually sit
  close together in the file, so one range request fetches them (audio packets in between are skipped when slicing).
- **Decode forward, show backward.** `VideoDecoder` decodes the run in order. Each `VideoFrame` is drawn at stage
  size into an `ImageBitmap` and closed at once, because a full-size frame holds several MB of decoder memory. The
  bitmaps are shown newest first, at the frame the playback clock gives.
- **Ahead of time.** While one run plays, the previous run (the GOP before it) is fetched and decoded, so playback
  crosses a keyframe without a gap. At most two runs are held. Very long GOPs (screen recordings can be 10 s) keep
  every *n*th frame to stay within 240 bitmaps, about 300 MB at 720p; the clock's frame then shows the nearest one
  held.
- **Never blocks.** If the frame the clock wants isn't decoded yet, the last one stays up; the sound never waits.
- **Handover.** The canvas covers the video while the tape plays. Back at forward 1×, the element seeks to the
  frame-middle time of the frame on screen, and the canvas hides once that frame is shown
  (`requestVideoFrameCallback`), so the picture never jumps.

### 7b. The fallback: stepping the media element

Used when any of these is true: `VideoDecoder` doesn't exist (older Safari, some embedded browsers),
`VideoDecoder.isConfigSupported` says no for this file's codec, the index can't be built (a stream without byte
positions), or the decoder reports an error mid-run (the app switches over for the rest of the session and says so
once, quietly, in the status line).

- Every frame-duration ÷ |rate|, the element seeks to the frame-middle time of the tape's frame.
  `requestVideoFrameCallback` reports when a frame is actually shown; if seeking falls behind, frames are skipped
  rather than queued, so the picture stays in step with the sound. It can look choppy on long-GOP video; the sound is
  smooth either way.

### 7c. Audio-only files

No picture; the stage waveform's playhead follows the tape.

## 8. One position for everything

While the tape plays, the element's `currentTime` is stale. A small **playback clock** answers "where is playback?"
for the whole app: the element's time when it plays, the tape's reported position when the tape plays (posted from
the worklet about 30 times a second, and extrapolated by `currentTime + rate × elapsed` between messages). The
timecode, the playheads, the silence stepper and Skip silences all read the clock, so they never disagree.

## 9. Skip silences and cut sequences in reverse

The tape respects what playback plays (§11a of `TIMELINE.md`), checked each time the tape clock moves
(`findReverseAction`, `useReverseJumps`): playing backward into removed material jumps to the last frame of the
previous kept range (the worklet fades out and back in), mirroring the forward rule; with gaps left it mutes outside
the clips instead; reaching the start stops (or, with Loop, jumps to the last range's end).

Seeking or stepping while the tape plays stops it first (`withTapeStops`), and a zoomed timeline follows the
playhead back, keeping it a quarter of the way in from the left.

## 10. Testing it

Ears aren't a test, so the parts that decide what you hear are pure functions with unit tests:

- `readSample` (interpolation, chunk edges), `smooth` (rate response), the chunk planner (which ranges to fetch for a
  position, direction and holding limit), the reverse jump rule, and position-to-frame mapping (exact frames at
  48 kHz for 23.976, 25, 29.97 DF and audio-only hundredths).
- **An offline render test** in the browser: an `OfflineAudioContext` runs the real worklet over a known ramp signal
  at rate −1 and checks the output is the ramp reversed, sample for sample.
- The run planner (which packets and which byte range for a frame, the bitmap limit and the every-*n*th rule) and
  the index reader (typed arrays from ffprobe's output) are pure and unit-tested; the server test checks the index of
  the fixture against its known frame count and keyframes.
- **Browser tests** check behavior you can see: J makes the timecode count down, L returns to forward, K stops; a
  drag moves the position and leaves it on a whole frame; reverse into a removed silence jumps over it;
  reverse video draws on the canvas with WebCodecs, and with `VideoDecoder` removed from the page the same test passes
  on the stepping fallback.

## 11. How it maps onto this app

| Piece | Where |
|---|---|
| Scrub audio: decoded once on first request (raw 48 kHz 16-bit stereo, `scrub.pcm`), cached next to the upload; byte-range route `GET /api/media/:id/scrub` | `lib/server/decodeScrubAudio.ts`, `app/api/media/[id]/scrub/route.ts` |
| Pure tape math: `readSample`, `smoothRate`, `planChunks`, sample/frame mapping; the reverse jump rule beside the forward one | `lib/tape/*`, `lib/timeline/findReverseJump.ts` |
| The worklet, wrapping the pure tape (`handleTapeMessage`, `advanceTape`); bundled by `pnpm worklet` (rolldown) into `public/worklets/tape.js`, since Turbopack doesn't compile worklets and the security policy blocks blob scripts | `workers/tape.worklet.ts`, `scripts/buildWorklet.ts` |
| Audio graph, chunk loader, handover (fades are in the worklet) | `components/player/tape/*` (`createTape`, `createChunkLoader`, `useReversePlayback`) |
| Playback clock: the tape clock, read by `useCurrentTime` through a context while the tape plays | `components/player/tape/createTapeClock.ts`, `TapeClockContext.ts` |
| J / L shuttle, Scrub audio setting (on by default) | `createShuttle`, `components/player/tape/useScrubAudio.ts`, `useScrubDrag.ts`, the Playback settings group |
| Video packet index (binary, cached, layout in `encodeVideoIndex`); route `GET /api/media/:id/video-index` | `lib/server/readVideoIndex.ts`, `lib/media/videoIndex/*`, `app/api/media/[id]/video-index/route.ts` |
| Pure run planning: display order, packets and byte range for a frame, bitmap limit | `lib/reverse/sortByPresentation.ts`, `lib/reverse/planRun.ts` |
| Reverse video: picks WebCodecs or stepping (index fetched on the tape's first play) | `components/player/tape/useReverseVideo.ts`, `fetchReverseIndex.ts` |
| WebCodecs decoding into bitmaps; the run cache; the canvas over the video | `components/player/tape/decodeRun.ts`, `createRunCache.ts`, `useDecodedVideo.ts`, `components/player/ReverseCanvas.tsx` |
| The stepping fallback (built first, so reverse always has a picture) | `components/player/tape/useSteppedVideo.ts` |

**Build order**, one reviewed commit each:
1. The scrub audio and its byte-range route (with exact-sample tests).
2. `lib/tape` pure math and its tests.
3. The worklet and `useTape`: J plays genuinely backward, K stops; offline render test.
4. The playback clock, so timecode and playheads follow the tape.
5. Shuttle speeds (J/L repeated) and reverse video by stepping (the fallback, first, so reverse always works).
6. The video packet index and its route (with tests against the fixture's frames and keyframes).
7. `lib/reverse` run planning and its tests.
8. WebCodecs reverse video on the canvas, falling back to stepping; browser tests for both paths. Needs a 4:2:0
   H.264 test video: the current fixture is High 4:4:4, which browsers' decoders usually reject.
9. Scrub audio on drag, with the setting.
10. Skip silences and cuts in reverse (§9), with `findReverseJump` (already written in step 2).

Built so far: steps 1–10.

## 12. Decisions made

1. **Forward shuttle (L at 1.25× up to 4×) stays on the media element** with its pitch kept by the browser, like a
   video player; Tape-style pitch (Settings, off) turns that off so it sounds like fast tape, as in most NLEs (non-linear editors, such as Premiere Pro and DaVinci Resolve). The alternative, the tape for every speed, would make 2× forward heavier for no audible gain.
2. **Reverse video with WebCodecs now** (decided), stepping the element as the fallback when WebCodecs or the
   file's codec isn't supported. Packets come from an ffprobe index and byte ranges of the original file rather than
   a demuxer library such as mp4box.js: no new dependency, and it covers MKV and WebM too.
3. **The scrub audio is decoded on first use**, not at upload, so uploads stay fast. The first J or drag on a
   long video waits a few seconds while it's decoded, with no status shown (DECISIONS #98).

## 13. Normal pitch at speed (grains)

Faster than 1×, the tape keeps the pitch by overlap-adding grains instead of reading the source faster. A grain is
2,048 output samples; a new one starts every 1,024 (half a grain), so two always overlap. Each grain reads the
source at 1× in the playing direction, starting where the tape's position has reached at the faster rate, and is
shaped by a Hann window, $w(x) = \tfrac{1}{2} - \tfrac{1}{2}\cos 2\pi x$; at half-grain overlap the two windows add
up to exactly 1, so the level stays even. The tape's position (and so the clock, the playhead and the handover) still
moves at the full rate. At exactly 1× the tape reads directly, so handovers stay sample-exact. Tape-style pitch
(Settings, off by default) reads the source faster instead, as before.
