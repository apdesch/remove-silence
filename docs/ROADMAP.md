# Remove Silence — Roadmap

Sprints 1–6 built v1.0.0, one week each, on a branch a day; they're summarized here by day, and the commits and pull
requests hold the detail. The releases since then, and what's planned, are under Phase 2. Working rules live in
[CLAUDE.md](../CLAUDE.md).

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

## Sprint 6 — Docs, final audit and release (done)
Goal: docs anyone can read quickly, no bloat, and v1.0.0 shipped as a public repo.
- Mon: docs cleanup: decisions numbered and shortened, finished sprints collapsed, every doc checked against the
  code. (done)
- Tue: README landing page with real screenshots, and the setup plan from the audit. (done)
- Wed: diagram and formula fixes, `pnpm setup:system`, the ffmpeg start check and notice, supported files in the
  README, the final audit and its refactors, and the v1.0.0 release with a CHANGELOG. (done)
- Go public: history scanned for secrets, description and topics set, the repo made public, and `main` protected
  (pull requests with passing CI, no force-pushes or deletion). (done)

### After release — Postmortem (done)
Retrospective, a house-rules and code audit, and backlog triage; the outcomes are in DECISIONS (#100–#107) and
the plan below.

## Phase 2 — Releases after v1.0.0

Versions go by size: **patch** (1.0.1) for copy and bug fixes, **minor** (1.1.0) for small features, **major**
(2.0.0) for big ones. Each release is a [GitHub milestone](https://github.com/apdesch/remove-silence/milestones)
holding its issues; the issues hold the detail, and this file holds the order and the reasons. Branches are named
for their release (`v1.1.0/waveforms`); internal work uses `internal/<topic>` and ships between releases with no
version. Each release ends with `/release`.

### Current sprint

None is running. Work is paused after 1.3.4, and the next sprint is planned with `/sprint`, starting from 1.4.0.

**Last: Sprint 7** (Dec 7–13, done). All 16 issues closed, and 1.2.1, 1.2.2 and 1.3.0 shipped. **Goal:** fix what's
broken: long files stay light, audio stays in sync, messages tell the truth, and verify gets faster.

1. #158 Mock UI first and try its feel live before finishing it
2. #160 Faster verify and CI, and a verify-devices skill
3. #147 Lint blank lines between top-level declarations
4. #149 Record the volume meter's decisions in DECISIONS
5. #151 Patch updates and a clean pnpm audit after 1.2.0
6. #159 Test detection with sound outside human hearing
7. #154 Maximum zoom can pass the browser's width limit on long files
8. #155 A full disk reads as an unreadable file
9. #157 Say which audio track is used when a file has several (mockup first)
10. #156 Say when a video's frame rate varies (mockup first)
11. #153 The first reverse or scrub on a long video shows nothing while it waits (mockup, then a live try)
12. #150 Two blade-tool tests are flaky on iPhone
13. #134 WebKit test: K sometimes doesn't pause at 1.25×
14. #152 Audio offset from video in MP4 edit lists is ignored
15. #29 Stream PCM in chunks for long files
16. #161 Measure load time and trim what loads before it's needed

**Change to try:** fix first; when retries turn into guessing, propose a workaround instead (the NES border).

### Milestones

| Priority | Milestone | Goal |
|---|---|---|
| P0 | Internal | House rules, skills, faster verify, steadier tests, lean docs |
| P0 | 1.0.1 · Fixes (done) | ffmpeg errors in the terminal, a cap on ffmpeg processes, a no-audio popup, an upload-only start screen |
| P1 | 1.1.0 · See and cut (done) | Real waveforms, a blade tool and a resizable timeline, to find and cut a cough mid-sentence |
| P1 | 1.2.0 · Hear it (done) | Audio fades at cuts and a volume meter |
| P0 | 1.2.1 · Exact scrubbing (done) | Scrubbing and the waveform match what's heard, plus fixes found in real use |
| P0 | 1.2.2 · Fixes, part two (done) | Playback glides past silences, frame steps play their audio, variable frame rates stay in sync |
| P0 | 1.3.0 · Edit the silences (done) | Split, add, draw and trim silences instead of clips; editor crossfades; MP4 audio offsets, long files |
| P0 | 1.3.1 · Smooth skips (done) | Skips no longer freeze on videos whose keyframes are far apart |
| P0 | 1.3.2 · Crossfade details (done) | Other editors timelines describe their crossfades in full, only tested editors are named, and a video's silent ending is removed |
| P0 | 1.3.3 · Audit fixes (done) | Corrupt audio samples, uploads canceled as they finish, and Next.js's usage reports turned off |
| P0 | 1.3.4 · Package updates (done) | Next.js's security fixes, with Radix, Playwright and the small tools brought up to date |
| P1 | 1.4.0 · Quality of life | A centered fixed playhead, a sliding theme list, an export progress fill, smooth zoom, audio on hover, shortcuts in tooltips |
| P1 | 1.5.0 · Keyboard and selection | Type a timecode, shortcut presets, I/O marks, the whole app by keyboard, multi-select |
| P1 | 1.6.0 · Make it yours | An accent color, high contrast, workspaces and their files |
| P2 | 1.7.0 · Smooth scrubbing | One frame cache for gliding scrubs and smooth reverse, and a faster timeline if it measures slow |
| P2 | 2.0.0 · AI speech detection | Silero VAD, to tell speech from room tone, noise and music |
| P2 | 3.0.0 · CLI and MCP | Find and remove silences from a terminal, scripts or a chatbot, locally; batch processing comes with it |
| P3 | 4.0.0 · Blackmagic RAW | Sound, editor timelines and picture, through an optional helper for the picture |
| P3 | Later | Pro Tools AAF, a landing page, transparency in exports; order decided after 3.0.0 |

**Not planned** (closed with a reason, can be reopened): syncing several sources, a standalone audio engine, an
in-browser PWA, transcription of any kind and audio cleanup or voice isolation (out of scope: the app finds and
removes silence), high frame rates, and video thumbnails.
