---
name: nle-formats
description: Rules for writing Remove Silence's NLE timeline exports (Premiere FCP7 XML, Final Cut Pro FCPXML, OpenTimelineIO for DaVinci Resolve and others, CMX3600 EDL for Avid) and their tests. Use when creating or changing anything under lib/export, writing export tests, or debugging why an export won't import into Premiere, Resolve or Avid.
---

# NLE export formats

Remove Silence exports the **kept ranges** (frames to keep after ripple delete) as a timeline that references the
original source file, so the editor can keep working in their NLE. This skill holds the format rules.

Each rule is tagged:
- **[spec]** comes from the format's documentation or common practice and has **not yet** been checked by importing
  one of our exports.
- **[verified]** has been confirmed by importing a real export into that NLE. Record the NLE version and date.

When a manual import confirms or contradicts a rule, update its tag here in the same commit as any code fix.

## Shared model (applies to every format)

Inputs to every writer:
- `toNleTimeline`'s description: the file name (never a path; the browser doesn't know it), exact frame rate as a fraction (`24000/1001`), start timecode and its
  drop-frame flag, total frames, whether it has video, and its audio channels and sample rate
- the kept clips, in source frames, sorted and non-overlapping, each with its record position

Rules:
- With ripple, clips sit back to back: record in = the sum of the earlier clips' lengths. With Leave gaps, each clip
  keeps its source position and the space between becomes a gap. **[verified]**
- Source timecode = source start timecode + source frame. Use `lib/timecode` for every conversion; never hand-roll
  timecode math in a writer. **[spec]**
- The timeline starts at the file's own start timecode (a Broadcast Wave time reference for audio, else zero).
  **[verified]**
- Every writer gets the standard rate: a rate within 0.001 fps of one (an encoder's 2997/100) is written as it
  (30000/1001) by `toEditorRate`; frame counts don't change. **[spec]**
- A variable-rate video's timeline goes on a standard rate (`toSteadyRate`), its edges on the nearest frame. Resolve
  places the file itself by time, at the rate it claims, but plays a timeline at a rate it doesn't know (27.01 fps) at
  24. **[verified: Resolve 21, 2026-12-10]**
- Any format that states an audio sample rate writes the source's own, from the probe (`sampleRate` on the
  timeline), never a fixed 48 kHz (#136). FCP7 XML, OTIO and the EDL state none today. **[spec]**
- Drop-frame applies only at 29.97 and 59.94 (`isDropFrameRate`). Every format must state drop-frame vs non-drop
  explicitly. **[spec]**
- Audio-only sources use the editor rate chosen in the Export menu (29.97 by default), each clip rounded outward to
  whole frames (`toAudioFrames`, DECISIONS #74). **[verified]**
- Writers are pure functions that return a string. File writing and downloads live elsewhere. **[project rule]**

## Premiere Pro: FCP7 XML (`xmeml`)

- Root: `<?xml version="1.0" encoding="UTF-8"?>`, `<!DOCTYPE xmeml>`, `<xmeml version="4">`. **[verified]**
- Rates use `<rate><timebase>24</timebase><ntsc>TRUE</ntsc></rate>`. The timebase is the rounded rate;
  `ntsc` is `TRUE` for x/1001 rates and `FALSE` otherwise. **[spec]**
- Structure: `xmeml > sequence > (name, duration, rate, timecode, media > (video > track > clipitem…),
  (audio > track > clipitem…))`. **[spec]**
- Each `clipitem` has `name`, `duration` (source length), `rate`, `in`/`out` (source frames), `start`/`end` (record
  frames), and a `file`. **[spec]**
- Write the full `<file id="file-1">` (with `pathurl`, `rate`, `duration`, `timecode`, `media`) on the first clipitem
  only; later clipitems use `<file id="file-1"/>`. **[spec]**
- `pathurl` is the file name as a relative URL, percent-encoded (spaces, `#`, unicode): the browser never sees the
  original's folder, and a relative path resolves against the XML's folder. **[verified: Premiere, 2026-12-01 and
  2026-12-11; Resolve 21.2.1, 2026-12-11]** A `file:///name` URL made Premiere ask for the file. **[verified:
  Premiere, 2026-12-11]**
- Link each video clipitem to its audio clipitems with `<link>` entries (`linkclipref`, `mediatype`, `trackindex`,
  `clipindex`), every piece listing all of them, so they move together. **[spec]**
- An audio-only sequence still writes `media > video > format` with a frame size: without a video section Premiere
  reported "no sequences found". **[spec: confirm the import works]**
- **Crossfades:** a `transitionitem` between two clipitems on each audio track (never video): `rate`, `start` and
  `end` (record frames, centered on the cut), `alignment` `center`, and an `effect` named `Cross Fade (0dB)`,
  `effectid` `KGAudioTransCrossFade0dB`, `effectcategory` `crossfade`, `effecttype` `transition`, `mediatype`
  `audio`. **[verified: Premiere, 2026-12-11]**
  - A clip's `start` or `end` at a transition is `-1`, and its `in` or `out` reaches half the fade under it (in 2
    frames earlier, out 2 later, for 4 frames). At the cut itself, Premiere put every audio clip 2 frames late.
    **[verified: Premiere, 2026-12-11]**
  - `clipindex` in a `<link>` counts every item in the track, transitions too. Counting only clips linked each picture
    to another clip's sound. **[verified: Premiere, 2026-12-11]**
  - Resolve reads it in sync with its crossfades, but asks to locate the media, while the same XML without
    transitions links by itself. **[verified: Resolve 21.2.1, 2026-12-11]** Resolve users get OTIO anyway.
- Sequence timecode: `<timecode><rate>…</rate><string>01:00:00:00</string><frame>…</frame>
  <displayformat>NDF</displayformat></timecode>`. Use `DF` for drop-frame. **[spec]**

## DaVinci Resolve: OpenTimelineIO

- Resolve gets an `.otio` (DECISIONS #137). It finds a video saved beside the timeline by its
  bare name, in a new project too, and keeps each clip's picture and sound linked. **[verified: Resolve 21.2.1,
  2026-12-10]**
- `target_url` isn't percent-encoded: Resolve looked for `D%C3%ADa%201.mov` on disk. Spaces, accents, `#` and
  parentheses work as they are. **[verified: Resolve 21.2.1, 2026-12-10]**
- OTIO can't say drop-frame. Resolve turns `global_start_time` into a non-drop clock and keeps that label, so
  `writeResolveOtio` writes the frame that reads as the file's start (108000 for `01:00:00;00`). The timeline is
  drop-frame when the project is. **[verified: Resolve 21.2.1, 2026-12-10]**
- It doesn't find the video from FCPXML or FCP7 XML: those need an absolute path, which a browser can't know.
  **[verified: Resolve 21.2.1, 2026-12-10]**

## Final Cut Pro (current): FCPXML

- Current Final Cut Pro imports FCPXML, never the classic FCP7 `xmeml`. **[spec]**
- It reads FCPXML 1.11: the sequence imported with its cuts in order. **[verified: Final Cut Pro, 2026-12-01]**
- The project's format must be one of Final Cut's named formats (`FFVideoFormat1080p2997`, `findFormatName`). A
  640x360 sequence format failed with "Encountered an unexpected value (…/sequence[1]/@format)". A standard size gets
  its name on the file's format; any other size keeps an unnamed format for the asset, and the project gets a named
  1080p format (`r3`) that Final Cut scales the file into. **[verified: Final Cut Pro, 2026-12-01]**
- Time is rational seconds, not frames: a value of `n` frames at `num/den` fps is written `"${n * den}/${num}s"`,
  reduced, and whole seconds may be written `"${s}s"`. Example: 24 frames at 24000/1001 is `"24024/24000s"`, which
  reduces to `"1001/1000s"`. **[spec]**
- `resources` holds a `format` (`frameDuration="1001/24000s"`, width, height) and an `asset` (`start`, `duration`,
  `hasVideo`, `hasAudio`, `format`, with a `media-rep kind="original-media" src="…"`). **[spec]**
- `src` is the file name as a relative URL, percent-encoded, so the timeline links when it's saved beside the
  original. A `file:///name` URL left the clips offline with no prompt to relink. **[verified: Final Cut Pro,
  2026-12-11]**
- **Crossfades:** the picture in the main spine as bare `<video ref offset start duration/>` elements; the first
  holds `<spine lane="-1" offset="{its start}" format="{the project's format}">` of `<audio … role="dialogue"/>`
  elements, offsets counted from the lane's start. Between two of them, a `<transition name="Cross Dissolve">`
  centered on the cut, holding `<filter-video ref="r4" name="Cross Dissolve"/>` and `<filter-audio ref="r5"
  name="Audio Crossfade"/>` (resources `FxPlug:4731E73A-8DAC-4113-9A30-AE85B1761265` and `FFAudioTransition`).
  Without the lane's `format`, every transition is dropped. Nothing shorter than 4 frames imports: a 2-frame one
  fails with "Encountered an unexpected value (…/transition[n])". **[verified: Final Cut Pro, 2026-12-11]**
- Timeline: `library > event > project > sequence (format, tcStart, tcFormat="NDF"|"DF") > spine > asset-clip…`.
  Each `asset-clip` has `ref` (the asset id), `offset` (record start), `start` (source start) and `duration`.
  **[spec]**
- `start` on an asset-clip is in the asset's timeline, so include the source start timecode. **[spec: verify]**
- The asset's `audioRate` is the file's own rate (`44100`); the sequence's is the matching project rate (`44.1k`)
  when Final Cut offers it (32k, 44.1k, 48k, 88.2k, 96k, 176.4k, 192k), else `48k`. Final Cut's own
  export of a 44.1 kHz file says `44100` and `44.1k`. **[spec: confirm the import]**

## OpenTimelineIO (`.otio`)

- Plain JSON. Every object names its schema: `{"OTIO_SCHEMA": "Timeline.1", …}` holding a `Stack.1` of `Track.1`
  (`"kind": "Video"` / `"Audio"`), whose children are `Clip.1` and `Gap.1`. **[spec]**
- Times are `RationalTime.1` (`value`, `rate`) and ranges `TimeRange.1` (`start_time`, `duration`); keep values in
  whole frames at the file's rate so timecode never drifts. **[spec]**
- Clips point at the original file with `ExternalReference.1` (`target_url`, `available_range`); `target_url` is
  the bare file name, not percent-encoded (see DaVinci Resolve). **[verified: Resolve 21.2.1, 2026-12-10]**
- **Crossfades:** a `Transition.1` between two clips on the Audio track only: `name` `Cross Fade 0 dB`,
  `transition_type` `SMPTE_Dissolve`, `in_offset` and `out_offset` each half the fade, `metadata` `{}`. The clips
  keep their source ranges; the fade reaches into the removed media. Imported with the crossfades on the audio and
  none on the picture. **[verified: Resolve 21.2.1, 2026-12-11]**
- Resolve **[verified: 21.2.1, 2026-12-10]** and recent Premiere Pro import it; Avid's support is a preview; Final Cut
  Pro has none natively. **[spec]**

## Avid Media Composer: CMX3600 EDL

- Header: `TITLE: <name>` (max 70 characters) then `FCM: NON-DROP FRAME` or `FCM: DROP FRAME`. **[spec]**
- One event per kept range per track, in fixed columns:
  ```
  001  AX       V     C        01:00:00:00 01:00:02:00 01:00:00:00 01:00:02:00
  * FROM CLIP NAME: interview_take3.mp4
  ```
  Columns: event number (3 digits), reel (8 characters max), track (`V`, `A`, `A2`, `AA` for stereo pair,
  `B` for video plus audio), transition (`C` for cut), source in, source out, record in, record out. **[spec]**
- The reel is the file's name, up to 8 letters, digits or `_` (`AX` if none is left), with `* FROM CLIP NAME:` and
  `* SOURCE FILE:` comments. An EDL holds no path, so the clip must be in the media pool before the import; Resolve
  then links every event. **[verified: Resolve 21.2.1, 2026-12-11]** Avid itself is unchecked.
- Out points are exclusive: an event covering frames 0–47 at 24 fps has source out `00:00:02:00`. **[spec]**
- Lines end with LF; Resolve reads them. **[verified: Resolve 21.2.1, 2026-12-11]**
- **No crossfades:** audio dissolves written as Resolve exports them (a held `C` line, then `D 004`, under one event
  number) failed everywhere we could test. Premiere skipped each one ("EDL import error at event n - skipped") and
  Resolve dropped them without a word, on track `A` or `AA` and with reel `AX` or the file's. The EDL keeps hard
  cuts. **[verified: Premiere and Resolve 21.2.1, 2026-12-11]**
- **Premiere** imports the hard-cut EDL with every cut in place, as offline clips, one per event, each linked by
  hand. `AA` becomes two mono channels, so linking a stereo file asks to delete the second channel's pieces. Premiere
  users get the XML instead. **[verified: Premiere, 2026-12-11]**
- Event numbers run 001–999; more than 999 events needs a decision (split files or EDL variants). **[spec]**

## Testing checklist

For every writer:
1. **Structure:** XML parses (FCP7 and FCPXML); EDL lines match the column layout exactly.
2. **Totals:** the sum of event or clip durations equals the total of the kept ranges.
3. **Continuity:** record timecodes are contiguous, with no gaps or overlaps.
4. **Drop-frame:** the DF/NDF flag matches the source rate, at 23.976, 25, 29.97 DF and 59.94 DF.
5. **Escaping:** names and paths with spaces, `&`, `<`, quotes and unicode survive (XML-escaped and URL-encoded).
6. **Start timecode:** a source starting at `01:00:00;00` exports source timecodes offset by it.
7. **Edge cases:** a single kept range, a range at frame 0, a range ending at the last frame, audio-only sources.
8. **Manual import** (before marking a rule [verified]): Premiere File > Import; Resolve File > Import > Timeline;
   Avid import the EDL through its EDL tools. Note the NLE version and date next to each rule you confirm.
