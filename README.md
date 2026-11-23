# Remove Silence

A local, offline browser app that marks the silent parts of spoken audio or video on a timeline, lets you edit them,
ripple-deletes them, and exports media or an NLE timeline (Premiere XML, Resolve FCPXML, Final Cut Pro FCPXML, OpenTimelineIO, Avid EDL).

- Plan: [docs/PLAN.md](docs/PLAN.md)
- System design (diagrams and formulas): [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md)
- Tooling (skills, agents, helpers): [docs/TOOLING.md](docs/TOOLING.md)
- Design spec (must be followed): [docs/DESIGN_SPEC.md](docs/DESIGN_SPEC.md)
- Roadmap (sprints and daily commits): [docs/ROADMAP.md](docs/ROADMAP.md)
- Decision log: [docs/DECISIONS.md](docs/DECISIONS.md)

## Requirements

- Node.js 24+
- pnpm 12+
- ffmpeg and ffprobe on `PATH`

## Run

```bash
pnpm install
pnpm build && pnpm start   # http://127.0.0.1:3000 (bound to localhost only)
```

For development: `pnpm dev`.

## Try it

```bash
pnpm samples   # writes spoken sample files to samples/
pnpm dev       # http://127.0.0.1:3000
```

`pnpm samples` uses ffmpeg's built-in speech synthesiser (flite) to make a short interview with pauses of different
lengths, so the sliders have something to work on:

| File | What it's for |
|---|---|
| `interview.mp4` | Everyday case: 25 fps video with clean speech |
| `interview-noisy.mp4` | Background noise; try raising the threshold or AI detection |
| `interview-2997df.mov` | 29.97 drop-frame timecode starting at `01:00:00;00` |
| `podcast.wav`, `podcast-noisy.wav` | Audio only |

If ffmpeg was built without flite, the samples use tone bursts instead of speech.

## Scripts

| Script | What it does |
|---|---|
| `pnpm verify` | Everything below, in order. Run before every commit. |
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
| pre-push | full `pnpm verify`, and fails if the build prints any warning | about 20 s |
