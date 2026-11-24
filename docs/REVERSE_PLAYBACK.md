# Reverse playback and scrub audio

How to play audio backwards, at shuttle speeds, and under a dragged playhead in a browser, with the position exact
to the sample. The first part is general and can be read on its own; the last part maps it onto this app.

*Status: proposed. Nothing here is built until it's approved.*

## 1. Why the media element can't do it

`<video>` and `<audio>` play forwards. `playbackRate` below zero is honoured only by Safari; Chrome and Firefox ignore
it or throw. Above 4× Chrome mutes the sound. Scrubbing by setting `currentTime` on every pointer move gives a
stutter of tiny restarts, each with a click, and never runs backwards.

So the element keeps doing what it's good at, forward playback at 1×, and everything else (reverse, fast shuttle,
scrubbing) is rendered by our own code in the Web Audio API, from decoded samples we control.

## 2. The audio graph

```mermaid
flowchart LR
  Chunks["PCM chunks<br/>(fetched around the playhead)"] -->|port.postMessage, transferred| Tape
  Tape["AudioWorkletNode: tape<br/>reads samples at any rate, either direction"] --> TapeGain[GainNode<br/>fade in/out]
  Element["&lt;video&gt;<br/>createMediaElementSource"] --> ElementGain[GainNode<br/>fade in/out]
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

- **Linear interpolation** between neighbouring samples keeps fractional rates smooth. It slightly dulls very high
  frequencies; a 4-point Hermite curve is the upgrade if anyone hears it. Speech sounds clean with linear.
- **Reverse is just a negative rate.** The same loop walks backwards, so reversed audio is the real samples in
  reverse order, not a trick.
- **A missing chunk plays silence** and the tape reports "starved", so the loader fetches faster; it never blocks the
  audio thread.

## 4. Feeding the tape: chunks around the playhead

A two-hour stereo file at 48 kHz is 2.7 GB as floats, too much to hold. The tape only ever needs the next few
seconds in the direction it's moving:

- **Chunks of 2 s** (96,000 frames) are fetched by sample range. Ahead of the playhead in the playing direction the
  loader keeps 3 chunks; behind it 1. At most 10 are held (about 7.7 MB for stereo), the farthest dropped first.
- **Chunks are transferred**, not copied, into the worklet (`postMessage(buffer, [buffer])`).
- **Sample-exact addressing.** The server decodes the file's audio once into a 48 kHz 16-bit WAV and serves byte
  ranges of it: sample *n* is at `headerBytes + n × blockAlign`. No time-based seeking is involved, so a chunk starts
  exactly where it says it does. (ffmpeg's `-ss` seeks to the nearest packet, which can be several ms off.)

## 5. Scrubbing: turning a drag into a rate

While the playhead is dragged, the pointer's speed becomes the tape's rate: the drag's distance in frames since the
last pointer event, over the time since it, in source samples per output sample.

```ts
const smooth = (current: number, target: number, seconds: number) => {
  const amount = 1 - Math.exp(-seconds / 0.03); // 30 ms time constant
  return current + (target - current) * amount;
};
```

- **Smoothing** moves the rate towards the target over about 30 ms, so jerky pointer events don't become a zipper
  noise. It runs inside the worklet, once per block.
- **When the pointer stops, the target is 0**: the sound slows to silence like a tape under a held reel, and starts
  again when the pointer moves. Speeds are clamped to ±4×.
- **A drag always ends exactly on a frame**: on release the position snaps to the frame under the pointer (and to an
  edge when snapping is on), and the media element takes over from there.

## 6. Handover between the element and the tape

| Input | Who plays | Rate |
|---|---|---|
| Space, L once | `<video>` | 1× |
| L again, again | `<video>` (`playbackRate` 2, 4; `preservesPitch = false`, so it sounds like fast tape) | 2×, 4× |
| J once, again, again | tape | −1×, −2×, −4× |
| Dragging the playhead or ruler (Scrub audio on) | tape | the drag's speed |
| K, or releasing the drag | stops; the position is kept | 0 |

Every switch happens at one position, in whole samples: the element pauses, the tape starts at the frame-middle
sample of the element's frame (fade in 5 ms), and on the way back the element seeks to the frame-middle time of the
tape's frame (fade the tape out 5 ms). The frame-middle seek is the same rule the rest of the app uses, so the
timecode never jumps by a frame at a handover.

## 7. Reverse video

The tape plays the sound; the picture has to follow. Until a later upgrade, the element shows it:

- **Frame stepping**: every frame-duration ÷ |rate|, the element seeks to the frame-middle time of the tape's frame.
  `requestVideoFrameCallback` reports when a frame is actually shown; if seeking falls behind (backwards seeking in
  long-GOP H.264 decodes from the last keyframe), frames are skipped rather than queued, so the picture stays in step
  with the sound.
- **Upgrade (later): WebCodecs.** Decode a run of frames forwards into `VideoFrame`s and draw them backwards on a
  canvas over the video. Smooth reverse at any speed, at the cost of memory for the decoded run.
- **Audio-only files** have no picture; the stage waveform's playhead follows the tape.

## 8. One position for everything

While the tape plays, the element's `currentTime` is stale. A small **playback clock** answers "where is playback?"
for the whole app: the element's time when it plays, the tape's reported position when the tape plays (posted from
the worklet about 30 times a second, and extrapolated by `currentTime + rate × elapsed` between messages). The
timecode, the playheads, the silence stepper and Skip silences all read the clock, so they never disagree.

## 9. Skip silences and cut sequences in reverse

The tape respects what playback plays (§11a of `TIMELINE.md`): playing backwards into removed material jumps to the
end of the previous kept range, mirroring the forward rule; reaching the start stops (or, with Loop, jumps to the
last range's end).

## 10. Testing it

Ears aren't a test, so the parts that decide what you hear are pure functions with unit tests:

- `readSample` (interpolation, chunk edges), `smooth` (rate response), the chunk planner (which ranges to fetch for a
  position, direction and holding limit), the reverse jump rule, and position-to-frame mapping (exact frames at
  48 kHz for 23.976, 25, 29.97 DF and audio-only hundredths).
- **An offline render test** in the browser: an `OfflineAudioContext` runs the real worklet over a known ramp signal
  at rate −1 and checks the output is the ramp reversed, sample for sample.
- **Browser tests** check behaviour you can see: J makes the timecode count down, L returns to forward, K stops; a
  drag moves the position and leaves it on a whole frame; reverse into a removed silence jumps over it.

## 11. How it maps onto this app

| Piece | Where |
|---|---|
| Scrub WAV: decoded once (48 kHz, 16-bit, the file's channels), cached next to the upload; byte-range route `GET /api/media/:id/scrub` | `lib/server/decodeScrubAudio.ts`, `app/api/media/[id]/scrub/route.ts` |
| Pure tape maths: `readSample`, `smooth`, `planChunks`, reverse jumps | `lib/tape/*` |
| The worklet, wrapping the pure tape | `workers/tape.worklet.ts` |
| Audio graph, chunk loader, handover and fades | `components/player/useTape.ts` |
| Playback clock replacing direct `currentTime` reads | `components/player/usePlaybackClock.ts` (used by `useCurrentTime`) |
| J / L shuttle, Scrub audio setting (on by default) | `useWorkspaceShortcuts`, the Playback settings group |
| Reverse video stepping | `components/player/useReverseVideo.ts` |

**Build order**, one reviewed commit each:
1. The scrub WAV and its byte-range route (with exact-sample tests).
2. `lib/tape` pure maths and its tests.
3. The worklet and `useTape`: J plays genuinely backwards, K stops; offline render test.
4. The playback clock, so timecode and playheads follow the tape.
5. Shuttle speeds (J/L repeated) and reverse video stepping.
6. Scrub audio on drag, with the setting.

## 12. Decisions for you

1. **Forward shuttle (L at 2×, 4×) stays on the media element** with pitch not preserved, so it sounds like fast tape,
   as in most NLEs. The alternative, the tape for every speed, would make 2× forward heavier for no audible gain.
2. **Reverse video by frame stepping first**, WebCodecs later. Stepping can look choppy on long-GOP phone video in
   reverse; the sound is always smooth.
3. **The scrub WAV is decoded on first use**, not at upload, so uploads stay as fast as now. The first J or drag on a
   long video waits a few seconds while it's decoded (with a short "Preparing audio…" status).
