@AGENTS.md

# Remove Silence: working rules

## Docs
- `docs/PLAN.md` and `docs/DESIGN_SPEC.md` are the source of truth. Change the doc first (with approval), then the
  code. What else a commit updates (CODE_MAP, SYSTEM_DESIGN, TIMELINE, DECISIONS, CHANGELOG, README) is in `/commit`.
- **The README stays current.** A change that alters what the README says or shows updates it in the same branch:
  the text, and only the screenshots whose content no longer matches the app, retaken the way they were made (same
  footage, crop, size and caption style). Screenshots that still match stay as they are. Closing an issue the README
  mentions (a known limit, a "not yet") means checking the README in the same branch. The README must be accurate
  even when other docs lag.
- **Markdown wraps at 120 characters** (DECISIONS #120). Lines that can't break are exempt: tables, headings, links
  and badges, HTML and code blocks.

## Code style
The goal: code that reads as if the user wrote it.
- **ESLint enforces:** arrow functions, no classes, `FC` components, one default export declared first and exported
  last, plain types (no `as`, `as const`, `satisfies`, `!`, `keyof`, `T["a"]`, `typeof` in types), 80 columns, at
  most three parameters, no nested ternaries, no mutated arguments, trailing commas, 2-space indents, a blank line
  around each multi-line top-level declaration (one-line constants and types may stay grouped; function bodies are
  left alone), function size and complexity, and imports in five groups (packages, `import type` lines, `@/lib`,
  `@/components`, `./`), sorted by path.
- A file has exactly its default export's name (`findSilentRuns.ts`); folders are lowercase. Tests mirror their file,
  one per source file; only repo-wide checks (`codeMap.test.ts`) are named for what they check.
- A constant lives in the module that uses it; its own module only when two or more modules need real data or
  configuration. Shared markup becomes a tiny component (`PlayheadMarker.tsx`), never a class-string module.
- Write a named type and annotate; zod schemas are `z.ZodType<Named>`. `readonly` types for domain data in `lib/`.
- Simple `if` on one line; few ternaries (early returns, `&&` in JSX). Clear, written-out names. No module-level
  `let`. Comments only state a *why* the code can't show, never a *what*; no JSDoc.
- Files and functions do one job: state and handlers in `use*.ts` hooks, UI sections in small components, pure logic
  in `lib/`. Coordinators read like `storeUpload`: named steps, each with its one-line early return. A helper used
  by one module stays private in it; it gets its own file when two or more modules use it, or when it's a tested
  domain unit (timing, security, parsing at a boundary).
- Long Tailwind class lists go in a named single-string constant (`triggerClassName`).

## Product rules
- **Scope first.** Every proposal (`/design`, `/backlog`, or an idea in conversation) starts with one question: does it
  fit the app's job, finding and removing the parts where nobody is speaking? Out of scope (DECISIONS #104, #115) is
  said first, with the reason, before any design.
- **Timecode never drifts (strict).** Every length, position and timecode comes from exact counts held as integer
  frames: decoded samples for audio (ffmpeg's decode, MP3 padding removed), the video track's own packet count for
  video. Never use the container's duration or the browser's media clock when an exact count exists. Audio-only
  playback streams ffmpeg's decoded WAV. Any timing change ships with a test pinning exact values.
- **Exports stay consistent.** A change to timing, fades or how a file is pointed at goes to every export, media files
  and every editor timeline, in the same branch. A format that can't follow is named, with the reason.
- Fail gracefully (DESIGN_SPEC §13): never show `NaN`, `undefined`, `Infinity` or raw errors; every view has a
  default state.
- Performance: no needless re-renders, memoize derived data, keep hot paths lean.
- The server binds to 127.0.0.1 only (except opt-in `pnpm dev:lan`, PLAN §6, which needs the user's go-ahead). Never
  pass user input to a shell; spawn ffmpeg with an args array.
- No unused code or dependencies (`pnpm knip`). Add a dependency in the commit that first uses it, at an exact
  version.

## Workflow
- **Never commit without showing the user the diff and getting approval** (`/commit`). Never `--no-verify`.
- Work follows `docs/ROADMAP.md` and its milestones, one branch per piece of work: `v1.1.0/waveforms` or
  `internal/<topic>`. Finished UI changes go through `/qa` before they're shown for review.
- **UI is mocked first.** Every visible change, a new feature or a bug fix, starts as a mockup: images in the app's
  own theme at 1440, 820 and 390 (a before and after for a fix), compared with real NLEs where they have the same
  control. Code starts only once the user approves it. Changes with nothing to see (a test, a timing fix, server
  code) skip this and the next step.
- **Feel is tried live before anything is finished.** When a picture can't show it (dragging, resizing, playback, a
  layout that changes with the window's width), build a rough prototype in the real app on the issue's branch: no
  tests, docs or polish, and two options behind a temporary switch when there's a real choice. The user tries it in
  `pnpm dev` (`pnpm dev:lan` on a phone). Tests, docs, `/qa` and the commit come only after they approve, with the
  losing option deleted. Slower for some tasks, but nothing finished is thrown away.
- `/day` pushes a finished branch and opens its pull request; the user merges once CI is green. Never merge a pull
  request unless the user runs `/merge`. Delete branches once merged. Releases use `/release`.
- **Every piece of work starts with an issue**, internal or found mid-task, so the board and GitHub both hold its
  history: file it (`/backlog`), then create its branch from the issue (`gh issue develop <n> --name <branch>
  --base main --checkout`) so GitHub lists it under Development.
- **The board follows the work** (`pnpm card <issue> "<column>"`): creating an issue's branch moves it to In progress,
  opening its pull request to In review. GitHub moves it to Done on merge or close. Planning moves cards into Up next
  (the current milestone) at any time, by anyone.
- **Weekly sprints** (DECISIONS #121): one week, Monday to Sunday, on the board's Sprint field. `/sprint` plans each
  week: a review of the last sprint, a short retro, then a goal and the week's issues, applied with `pnpm sprint`
  only after the user approves.
- **`/standup` each morning:** what shipped, the sprint's progress, what's waiting on the user, and a plan for the
  day; the top issue starts once the plan is approved.
- **`pnpm board` before starting any task.** It puts back any card the work doesn't support (In progress needs a
  branch, In review an open pull request, Done a closed issue), moves the running sprint's work into Up next, makes
  Up next's order its priority (the top card is P0) and sorts Ready. It prints the sprint's progress and any open
  work from an earlier sprint. The next task is the top of its queue; report every correction it prints.
- **Spend the user's usage carefully** (Claude Pro, 5-hour limits): run only the affected tests while working and
  the full `pnpm verify` once before the review; keep output and messages short; don't re-read files in context.
