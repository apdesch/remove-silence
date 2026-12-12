# Remove Silence

**Cut the pauses out of spoken audio and video, frame-exact, without leaving your computer.**

[![CI](https://github.com/apdesch/remove-silence/actions/workflows/verify.yml/badge.svg)](https://github.com/apdesch/remove-silence/actions/workflows/verify.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Release](https://img.shields.io/github/v/release/apdesch/remove-silence)](https://github.com/apdesch/remove-silence/releases)
[![Node 24+](https://img.shields.io/badge/node-24%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tests](https://img.shields.io/badge/tests-unit%20%2B%20e2e-brightgreen)](https://github.com/apdesch/remove-silence/actions/workflows/verify.yml)

<p align="center">
  <img src="docs/images/hero.png" alt="Remove Silence in the default dark theme: an astronaut interview paused mid-sentence, with eleven silences marked on the timeline below and the volume meter at its edge">
</p>

<p align="center">
  <img src="docs/images/feature-themes.png" width="272" alt="Ten themes, light and dark: the Settings menu in Everforest, listing all ten themes"><img src="docs/images/feature-detection.png" width="272" alt="Live detection settings: threshold, pre head, post tail and minimum to strip"><img src="docs/images/feature-timeline.png" width="272" alt="Trim or remove silences: a selected silence with trim handles, its name and range in the timeline's toolbar, and Delete first among the tools"><img src="docs/images/feature-export.png" width="272" alt="Export a file or a timeline: the Export menu with video, audio and editor formats"><img src="docs/images/feature-shortcuts.png" width="272" alt="Every shortcut rebindable: the keyboard shortcut editor with search"><img src="docs/images/feature-phone.png" width="272" alt="The full editor on a phone: the editor and its Export sheet">
</p>

Remove Silence finds every silence in an interview, podcast or voice-over and marks it on a timeline. Adjust the
regions, cut them in one step, then export a finished file or a timeline your editor opens with every cut in place.

## What it doesn't do

It does one job: it removes the parts where nobody is speaking, by cutting them out or leaving gaps (silenced, with
the length kept). It never changes how the rest sounds. So there's no noise reduction, voice isolation, music
removal, transcription or filler-word removal; your editor or a dedicated audio tool does those.

## Features

- **Live detection:** threshold, pre head, post tail and minimum to strip, with results as you drag; saved presets.
- **An editor's timeline:** real waveforms, zoom, snapping, trim handles, delete a marker to leave a pause in, split a
  clip, delete a stray clip, ripple delete or leave gaps, a timeline you can drag taller, and undo for everything.
- **Playback like a pro video editor:** J/K/L shuttle with real reversed audio, audio scrubbing (drag the playhead to
  hear the speech under it), Skip silences to hear the result before cutting, and a silence stepper.
- **A volume meter:** left and right levels at the playhead, beside the timeline, with the silence threshold marked on
  its scale and a warning when the audio clips.
- **Exact timecode:** lengths come from decoded samples and counted frames, never a container's guess; drop-frame and
  start timecode are supported.
- **Any format ffmpeg reads:** files the browser can't play (ProRes, DNxHR, 10-bit HEVC) get a frame-exact playback copy
  automatically.
- **Exports:** a finished file (same format as the source, MP4, QuickTime ProRes, WAV, MP3 or Ogg) cut to the exact
  frame and sample, with each cut's audio faded over 4 frames so it never clicks, or a timeline for Premiere Pro,
  DaVinci Resolve, Final Cut Pro, Avid or other editors with the same crossfades (Avid's EDL keeps hard cuts).
- **Yours to shape:** every shortcut rebindable, ten themes in light and dark, and the full app on a phone or tablet.

## Quick start

You need [Node.js 24+](https://nodejs.org) and [pnpm](https://pnpm.io). The app also needs
[ffmpeg](https://ffmpeg.org) 6 or newer (with ffprobe); `pnpm setup:system` checks for it and offers to install it.

```bash
git clone https://github.com/apdesch/remove-silence.git
cd remove-silence
pnpm install
pnpm setup:system           # checks ffmpeg (and mkcert), offers to install them
pnpm samples                # optional: spoken sample files in samples/
pnpm build && pnpm start    # http://127.0.0.1:3000
```

To install them by hand instead:

| System | ffmpeg | mkcert (only for phone testing) |
|---|---|---|
| macOS ([Homebrew](https://brew.sh)) | `brew install ffmpeg` | `brew install mkcert` |
| Ubuntu / Debian | `sudo apt install ffmpeg` | `sudo apt install mkcert` |
| Fedora | `sudo dnf install ffmpeg` ([RPM Fusion](https://rpmfusion.org)) | `sudo dnf install mkcert` |
| Windows ([winget](https://learn.microsoft.com/windows/package-manager/)) | `winget install Gyan.FFmpeg` | `winget install FiloSottile.mkcert` |

## Supported editors

Each editor gets the format it imports best. Save the timeline next to the original file and it links on import.
An EDL holds only clip names, so import the original into your editor first. With Fade audio at cuts on, every
timeline but the EDL gets the same 4-frame crossfades as exported files.

| Editor | Format | Crossfades |
|---|---|---|
| DaVinci Resolve | OpenTimelineIO | Yes |
| Adobe Premiere Pro | FCP7 XML | Yes |
| Final Cut Pro | FCPXML 1.11 | Yes |
| Avid Media Composer | CMX3600 EDL | No, hard cuts |
| Other editors | OpenTimelineIO | Yes |

## Supported files

Anything ffmpeg reads that has an audio track opens. If your browser can play the file, it plays as is; if not, the
app makes a frame-exact H.264 playback copy in the background. Detection and exports always use the original.
Not sure about a file? Drop it in: if the app can't open it, it says so and why.

| Video codec | Where you'll see it | Opens | Plays in the browser | Same as source exports as |
|---|---|---|---|---|
| H.264 (8-bit 4:2:0) | Phones, GoPro, DJI, Sony XAVC S, most consumer cameras | Yes | Yes | H.264 |
| H.264 (10-bit or 4:2:2) | Sony XAVC S-I and XAVC Intra, Canon XF-AVC, Panasonic AVC-Intra and AVC-LongG | Yes | Playback copy | H.264, same bit depth and chroma |
| HEVC / H.265 | iPhone, Sony XAVC HS, Canon, Panasonic, DJI | Yes | Usually (4:2:2 gets a copy) | HEVC |
| Apple ProRes (422 Proxy to 4444 XQ) | Atomos and other recorders, Blackmagic, ARRI, editor exports | Yes | Playback copy | ProRes, same profile |
| Avid DNxHD / DNxHR | Avid and Resolve exports | Yes | Playback copy | DNxHR (DNxHD becomes DNxHR HQ) |
| MPEG-2 | Sony XDCAM, HDV, older broadcast cameras | Yes | Playback copy | MPEG-2 |
| VP8, VP9, AV1 | Web downloads, screen recordings | Yes | Yes | Same codec |
| Motion JPEG, MPEG-4 Part 2 | Older cameras and webcams | Yes | Playback copy | Same codec |
| Other codecs ffmpeg reads (CineForm…) | Older or specialist cameras | Yes | Playback copy | H.264 |
| Camera raw: Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW | Cinema cameras | No | — | Export a ProRes or H.264 copy from your camera's software or Resolve first |

- **Containers:** MP4, MOV, MXF, MKV, WebM, AVI, MTS/M2TS (AVCHD) and MPEG-TS. Same as source keeps MP4, MOV, MXF,
  MKV, WebM and AVI when they can hold the file's codecs; everything else comes out as MKV.
- **Audio:** WAV and Broadcast WAV, AIFF, MP3, AAC/M4A, FLAC, ALAC, Ogg Vorbis and Opus, AC-3, and uncompressed PCM
  inside MOV, MP4 and MXF. Audio-only files show a waveform instead of a picture.
- **Frame rates:** any constant rate, such as 23.976, 24, 25, 29.97 and 59.94 (drop-frame or non-drop), 30, 50 and
  60, with the file's start timecode. Variable frame rate (common on phones and in screen recordings) uses the average
  rate, or 60 when that's under 24, and a standard one in editor timelines.
- **Good to know:** only the first audio track is used, with its channels mixed together for detection; a badge on the
  timeline says so when a file has several. Video-only files (such as Avid OP-Atom MXF, which keeps audio in separate
  files) can't be opened.

## How it works

```mermaid
flowchart LR
  Browser["Browser<br/>UI, detection worker,<br/>editor-timeline writers"] -- "upload, PCM,<br/>playback, exports" --> Server["Local Next.js server<br/>127.0.0.1 only"]
  Server -- "args array,<br/>never a shell" --> Ffmpeg[["ffmpeg / ffprobe"]]
  Server --> Temp[("private temp folder")]
```

Every length and position is a whole number of frames taken from exact counts (decoded samples for audio, the video's
own packets for video), so a file always shows the same timecode its editor will.
Details: [SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md).

## Privacy

Everything runs on your computer. The server listens on 127.0.0.1 only, rejects requests from other sites, and
sends nothing anywhere. Uploads stay in a private temp folder and are deleted when you close the file; anything left
behind for more than a day is cleared the next time the app starts.

## Testing on a phone

`pnpm dev:lan` serves the app over HTTPS on your network address, with a fresh sign-in link each run that turns away
every other device. It needs [mkcert](https://github.com/FiloSottile/mkcert), because iPhone Safari plays scrub and
reverse audio only on a secure page. Trust mkcert's `rootCA.pem` on the phone once (the script prints where it is):

- **iPhone:** AirDrop it, install it under Settings → Profile Downloaded, then turn on full trust under Settings →
  General → About → Certificate Trust Settings.
- **Android:** Settings → Security → Encryption & credentials → Install a certificate → CA certificate.

Never share `rootCA-key.pem`. `pnpm dev:lan --touch-debug` draws each finger for screen recordings of touch bugs.

## Development

| Script | What it does |
|---|---|
| `pnpm setup:system` | Checks for ffmpeg 6+ and mkcert and offers to install what's missing |
| `pnpm dev` | Development server on 127.0.0.1:3000 |
| `pnpm verify` | Typecheck, lint, knip, unit tests, then e2e on a production build |
| `pnpm test` / `pnpm test:e2e` | Vitest unit tests / Playwright on desktop Chromium, a Pixel 7 and an iPhone 15 (WebKit) |
| `pnpm samples` | Spoken sample files (ffmpeg's flite voice, or tones without it) |
| `pnpm clean:temp` | Removes test leftovers from the temp folder |
| `pnpm board` | Puts the project board back in line with the work (branches, pull requests, closed issues), moves the running sprint's work into Up next, sets Up next's priorities from its order, sorts Ready, and prints the sprint's progress and the queue; `--dry-run` only reports |
| `pnpm card <issue> "<column>"` | Moves an issue's card on the project board (adding it if it isn't there) |
| `pnpm sprint <issue>… [--next]` | Puts issues in the running weekly sprint on the board, or the next one with `--next` |

`pnpm install` turns on git hooks: pre-commit runs typecheck, lint, knip and unit tests; pre-push runs the full
verify. CI runs the same verify on every pull request. First e2e run: `pnpm exec playwright install chromium`.

Docs: [PLAN](docs/PLAN.md) (what it does) · [DESIGN_SPEC](docs/DESIGN_SPEC.md) (how it looks) ·
[SYSTEM_DESIGN](docs/SYSTEM_DESIGN.md) · [TIMELINE](docs/TIMELINE.md) ·
[REVERSE_PLAYBACK](docs/REVERSE_PLAYBACK.md) · [CODE_MAP](docs/CODE_MAP.md) (every file) ·
[DECISIONS](docs/DECISIONS.md) (why) · [TOOLING](docs/TOOLING.md) · [CHANGELOG](CHANGELOG.md).

## How it's built

A portfolio project in AI-assisted, spec-driven development. The code is written with Claude Code against specs I
own: the plan, design spec, code rules and roadmap come first, every change follows them, and each small commit is
reviewed and tested before it lands.

## Roadmap and contributing

Planned work lives in [issues](https://github.com/apdesch/remove-silence/issues) and on the
[project board](https://github.com/users/apdesch/projects/1); the schedule is in [ROADMAP](docs/ROADMAP.md). Bug
reports and ideas are welcome through the issue forms.

## Credits

An independent project, written from scratch. Its workflow is inspired by silence-removal tools such as Recut,
TimeBolt and AutoCut, and its editing conventions follow professional editors such as DaVinci Resolve, Premiere Pro
and Avid Media Composer. No code, designs or assets were taken from any of them, and the project isn't affiliated
with or endorsed by their makers; product names are their owners' trademarks, used only to describe compatibility.
Media work is done by [FFmpeg](https://ffmpeg.org), installed separately under its own license. The screenshots show
NASA's Crew-1 interview with JAXA astronaut Soichi Noguchi (NASA Johnson Space Center, public domain); no
endorsement by NASA or JAXA is implied.

## License

[MIT](LICENSE)
