# Remove Silence — Roadmap

Six one-week sprints. Each day is a branch (`sprint<N>/<day>-<topic>`) of small commits, each shown and approved;
working rules live in [CLAUDE.md](../CLAUDE.md). Sprints 1–5 are done and summarized by day; the commits and pull
requests hold the detail. Planned work uses one bullet per commit (Conventional Commits).

## Sprint 1 — Foundations and pure core (done)
Goal: a repo anyone could pick up, with all core logic as pure, tested functions.
- Mon: Next.js scaffold, strict TypeScript, lint rules, Vitest and Playwright, plan, spec and README. (done)
- Tue: frame ↔ timecode, non-drop and drop-frame, and safe formatters. (done)
- Wed: RMS in dBFS, silent runs, pre head and post tail, frame snapping. (done)
- Thu: region model, trimming, ripple delete into a cut list. (done)
- Fri: immutable undo/redo, key combos, default keymap with conflict checks. (done)
- Review: core demoed through unit tests. (done)

## Sprint 2 — Local server and media pipeline (done)
Goal: drop a file in, get metadata, playback and PCM back, safely.
- Mon: ffmpeg check at startup and media probing (streams, rate, start timecode, VFR). (done)
- Tue: localhost guard, streamed uploads with a size limit, friendly error messages. (done)
- Wed: range streaming, 16 kHz analysis PCM, cleanup on delete and at startup. (done)
- Thu: generated fixture media and e2e tests for upload, probe and playback. (done)
- Fri: waveform peak cache and detection in a Web Worker. (done)
- Review: `/security-review` of the server routes. (done)

## Sprint 3 — Editor UI (done)
Goal: design A on desktop, tablet and phone, with themes, a working timeline and every default state.
- Mon: security headers, React Compiler, theme tokens with a contrast test, settings menu. (done)
- Tue: responsive shell, drop zone, error boundaries, video stage, transport and timecode. (done)
- Wed: detection sliders with number inputs, phone and tablet sheets. (done)
- Thu: canvas waveform and ruler, regions, selection, scrubbing, zoom and pinch. (done)
- Fri: trim handles, keep/delete/undo in the UI, mono and stereo lanes. (done)
- Review: profiler pass and a real-phone test. (done)

## Sprint 4 — Editing workflow and exports (done)
Goal: the full daily loop: detect, adjust, cut, export to an editor.
- Mon: follow the playhead, hover playhead, snapping, ripple delete, Skip silences, silence stepper, keyboard
  handler, real reverse playback and scrub audio. (done)
- Tue: shortcut editor and detection presets. (done)
- Wed: playability check and frame-exact H.264 playback copies with progress. (done)
- Thu: media exports (MP4, QuickTime, audio) with progress, cancel and the export menu. (done)
- Fri: EDL, Premiere XML, Resolve and Final Cut FCPXML, OpenTimelineIO. (done)
- Overflow: transport rethink, iPhone audio and pinch fixes, bottom sheets on phones, spacing audit, accessibility
  with axe, export fixes. (done)
- Review: editor imports (Resolve, Final Cut and Premiere verified; EDL and OTIO in #17 and #18), security and
  code reviews. (done)

## Sprint 5 — GitHub, issues and pull requests (done)
Goal: run the project like a real team.
- Mon: CI on GitHub Actions; `main` stays unprotected (needs Pro on a private repo). (done)
- Tue: labels, issue forms, backlog filed as issues #2–#20, Kanban board. (done)
- Wed: day branches merge through pull requests opened by `/day`. (done)

## Sprint 6 — Docs, final audit and release
Goal: docs anyone can read quickly, no bloat, and v1.0.0 shipped as a public repo.

### Mon — Docs cleanup and code map review
- `docs: shorten every decision to 2–4 lines and number them all` (done)
- `docs: collapse the finished sprints in the roadmap`
- One commit per doc: PLAN, DESIGN_SPEC, SYSTEM_DESIGN, TIMELINE, REVERSE_PLAYBACK, EDGE_CASES, CODE_MAP, TOOLING,
  CLAUDE.md, README and the skills. Stale claims checked against the code, duplicates linked instead of repeated,
  PLAN and DESIGN_SPEC meaning unchanged (questionable rules listed for the user).

### Tue — README landing page and final audit
- `docs(readme): badges, screenshots and quick start for the public repo` (screenshots from the production build,
  shown before committing)
- Setup (from the audit): `docs:` plan it · `feat(setup): check for ffmpeg and mkcert and offer to install them` ·
  `feat(server): refuse to start without ffmpeg` · `feat(ui): explain when ffmpeg is missing`
- `chore: audit report` (posted for review, not committed): unused or duplicated code, a 2-hour detection profile,
  re-renders, bundle size, dependencies replaceable by a few lines. One `refactor:`/`perf:` commit per finding.

### Wed — Release
- `chore: release v1.0.0` (tag and GitHub release)
- Go public: scan the history for secrets, set the description and topics, make the repo public (confirmed with the
  user first), then protect `main` (CI required, no force-pushes).

### After release — Postmortem
- What worked and what didn't, and recommendations for the next project: skills, agents, workflows, and planning
  from the brainstorming stage, like a two-to-five-person startup that draws flows and diagrams before code.
- Anti-pattern audit of the code and of the house rules (CLAUDE.md, PLAN §3, lint), judged by real harm, not by
  difference from convention; each finding discussed first.
- Ideas to discuss, not planned:
  - Blade tool (B): split a clip at the playhead as a zero-length `kind: "split"` region, so Delete clip and undo
    work as they do now.
  - Shortcut presets (Pro Tools, Premiere, Resolve and others) plus saved user presets: filed as #31.
  - A transcript view with pause markers and SRT export (needs local speech-to-text; maybe a separate app).
  - Decided against: video thumbnails on the timeline (talking-head footage barely changes).

## Phase 2 backlog

The backlog lives in [GitHub issues](https://github.com/apdesch/remove-silence/issues) since Sprint 5, one issue per
idea with its full write-up and open questions (`/backlog` files new ones), tracked on the
[Kanban board](https://github.com/users/apdesch/projects/1). As filed:

- Features: Pro Tools export (#2) · accent color (#3) · audio fades at cuts (#4) · real waveforms (#5) · volume
  meter (#6) · AI speech detection, Silero VAD (#7) · syncing several sources (#8) · optional BRAW and R3D (#9) ·
  batch processing (#12) · Whisper filler words (#13)
- Performance: smooth video scrubbing (#10) · timeline canvas speed-ups (#11) · reverse video with WebCodecs (#15)
- Security: cap simultaneous ffmpeg processes (#16)
- Chores and docs: WebKit/iPhone e2e (#14) · confirm the EDL imports (#17) · confirm the OTIO import (#18) · mark
  Sprint 4 entries done (#19) · pull requests from `/day` (#20)
- Later: fully in-browser version, installable as a PWA (#23)
