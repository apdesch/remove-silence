# Remove Silence

A local, offline browser app that marks the silent parts of spoken audio or video on a timeline, lets you edit them,
ripple-deletes them, and exports media or an NLE timeline (Premiere XML, Resolve FCPXML, Final Cut Pro FCPXML, OpenTimelineIO, Avid EDL).

- What it does: [docs/PLAN.md](docs/PLAN.md) · how it looks: [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md)
- How it works: [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md), [docs/TIMELINE.md](docs/TIMELINE.md),
  [docs/REVERSE_PLAYBACK.md](docs/REVERSE_PLAYBACK.md) · every file: [docs/CODE_MAP.md](docs/CODE_MAP.md)
- Why: [docs/DECISIONS.md](docs/DECISIONS.md) · schedule: [docs/ROADMAP.md](docs/ROADMAP.md) · tools:
  [docs/TOOLING.md](docs/TOOLING.md)

## Notable features

| Area | Feature |
|---|---|
| Privacy | Runs entirely on your computer: the server binds to 127.0.0.1, nothing is uploaded anywhere |
| Timecode | Frame-exact everywhere: lengths come from counted frames and decoded samples, never a container's guess; drop-frame and start timecode supported |
| Detection | Threshold, pre head, post tail and minimum to strip, with live results; saved detection presets |
| Timeline | Waveform with zoom and snapping, trim region edges, keep or remove regions, delete clips, ripple delete or leave gaps, undo/redo |
| Playback | Skip silences, silence stepper, loop, speed and volume, fixed or follow playhead |
| Shuttle | J/K/L like an NLE: reverse playback with real reversed audio, speeds 1× to 4×, smooth reverse video |
| Scrubbing | Resolve-style scrub: normal-pitch audio snippets, reversed when dragging backward |
| Any format | Files the browser can't play (ProRes, DNxHR, 10-bit HEVC…) get a frame-exact playback copy automatically; BRAW and R3D get a clear way forward |
| Shortcuts | Every shortcut rebindable, with conflict checks |
| Media export | Same as source, MP4 (H.264/AAC), QuickTime (ProRes 422/PCM), WAV, MP3, Ogg, cut to the exact frame and sample |
| NLE export | Premiere XML, Resolve FCPXML, Final Cut Pro FCPXML, OpenTimelineIO, Avid EDL; Resolve, Premiere and Final Cut imports verified |
| Layout | Light and dark themes; works on desktop, tablet and phone |

## Requirements

- Node.js 24+
- pnpm 12+
- ffmpeg and ffprobe on `PATH`
- [mkcert](https://github.com/FiloSottile/mkcert) on `PATH`, only for `pnpm dev:lan` (testing on a phone)

### Installing ffmpeg and mkcert

| System | ffmpeg | mkcert |
|---|---|---|
| macOS ([Homebrew](https://brew.sh)) | `brew install ffmpeg` | `brew install mkcert` |
| Ubuntu / Debian | `sudo apt install ffmpeg` | `sudo apt install mkcert` |
| Fedora | `sudo dnf install ffmpeg` ([RPM Fusion](https://rpmfusion.org)) | `sudo dnf install mkcert` |
| Windows ([winget](https://learn.microsoft.com/windows/package-manager/)) | `winget install Gyan.FFmpeg` | `winget install FiloSottile.mkcert` |

Check with `ffmpeg -version`, `ffprobe -version` and `mkcert -version`. The sample files use ffmpeg's speech synthesizer
(flite) when it's there; most packaged builds include it.

## Run

```bash
pnpm install
pnpm build && pnpm start   # http://127.0.0.1:3000 (bound to localhost only)
```

For development: `pnpm dev`.

To try it on a phone on the same Wi-Fi: `pnpm dev:lan`, then open the printed link on the phone. It's opt-in, uses a
fresh token each run, and turns away every other device. FFmpeg still runs on your computer; the phone only needs a
browser.

LAN mode uses HTTPS, because iPhone Safari plays scrub and reverse audio only on a secure page. `pnpm dev:lan` makes
a certificate for your network address with mkcert (no password needed) and prints where mkcert's root certificate,
`rootCA.pem`, lives. Trust it on the phone once:

- **iPhone:** send `rootCA.pem` to the phone (AirDrop works), install it under Settings → Profile Downloaded, then
  turn on full trust under Settings → General → About → Certificate Trust Settings.
- **Android:** copy `rootCA.pem` to the phone and install it under Settings → Security → Encryption & credentials →
  Install a certificate → CA certificate.

Never share `rootCA-key.pem` from that folder: anyone with it can make certificates your phone trusts.

To film a touch bug, start it with `pnpm dev:lan --touch-debug`: a circle follows each finger and a panel shows the
timeline's zoom and the last touch events, so a screen recording shows what the browser saw.

## Try it

```bash
pnpm samples   # writes spoken sample files to samples/
pnpm dev       # http://127.0.0.1:3000
```

`pnpm samples` uses ffmpeg's built-in speech synthesizer (flite) to make a short interview with pauses of different
lengths, so the sliders have something to work on:

| File | What it's for |
|---|---|
| `interview.mp4` | Everyday case: 25 fps video with clean speech |
| `interview-noisy.mp4` | Background noise; try raising the threshold |
| `interview-2997df.mov` | 29.97 drop-frame timecode starting at `01:00:00;00` |
| `podcast.wav`, `podcast-noisy.wav` | Audio only |

If ffmpeg was built without flite, the samples use tone bursts instead of speech.

## Scripts

| Script | What it does |
|---|---|
| `pnpm verify` | Typecheck, lint, knip, unit tests, then e2e on a production build (the pre-push hook and CI run it) |
| `pnpm typecheck` | Generates Next route types, then `tsc --noEmit` (strict) |
| `pnpm lint` | ESLint, including the project code rules (arrow functions, declare-then-export, immutability) |
| `pnpm knip` | Fails on unused files, exports or dependencies |
| `pnpm test` | Vitest unit tests (`tests/unit`) |
| `pnpm test:e2e` | Playwright e2e on desktop Chromium and a mobile (Pixel 7) profile (`tests/e2e`) |
| `pnpm clean:temp` | Removes test leftovers from the temp folder (never the app's real media folder) |

First time running e2e tests: `pnpm exec playwright install chromium`.

## Git hooks

`pnpm install` turns on the hooks in `.githooks/` (via the `prepare` script):

| Hook | Runs | Takes |
|---|---|---|
| pre-commit | typecheck, lint, knip, unit tests | about 15 s |
| pre-push | full `pnpm verify`, and fails if the build prints any warning | a few minutes |

CI (`.github/workflows/verify.yml`) runs the same `pnpm verify` on every pull request.

## How it's built

A non-commercial portfolio project in AI-assisted, spec-driven development. The code is written with Claude Code
against specs I own: the plan, design spec, code rules and roadmap in `docs/` come first, every change follows them,
and each small commit is reviewed and tested by me before it lands. Decisions and their trade-offs are logged in
[docs/DECISIONS.md](docs/DECISIONS.md).

## Inspiration and credits

Remove Silence is an independent project, written from scratch. Its workflow is inspired by silence-removal tools
such as Recut, TimeBolt and AutoCut, and its editing conventions (J/K/L shuttle, scrubbing, ripple delete) follow
those of professional editors such as DaVinci Resolve, Premiere Pro and Avid Media Composer. The layout follows the
standard arrangement of video editors (viewer on top, timeline below, settings beside). No code, designs or
assets were taken from any of them, and the project isn't affiliated with or endorsed by their makers. Product names
are trademarks of their respective owners and are used here only to describe compatibility.

Media work is done by [FFmpeg](https://ffmpeg.org), which you install separately and which has its own license. Other
dependencies keep their own licenses, listed in `node_modules`.

## License

[MIT](LICENSE)
