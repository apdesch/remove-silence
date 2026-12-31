@AGENTS.md

# Remove Silence: working rules

Rules for code and for the interface are in `.claude/rules/`, and load when a matching file is opened with Read, Edit or
Write. Use those tools for code, not the shell, so the rules load.

## Docs
- **`docs/PLAN.md` and `docs/DESIGN_SPEC.md` are the source of truth.** Change the doc first (with approval), then the
  code. What else a commit updates is in `/commit`.
- **Docs never drift.** Code and the docs it changes go in one commit. When they disagree, stop and ask the user which
  is right. When a doc states a fact the code also holds (a shortcut, color, limit or preset), add it to
  `tests/unit/docsFacts.test.ts`. A docs audit (`/audit docs`) comes before every release.
- **The README is always accurate,** even when other docs lag. Closing an issue it mentions means checking it in the
  same branch.
- **US English everywhere:** interface text, docs, comments, names, tests, commits, issues and pull requests.
- **Markdown wraps at 120 characters** (DECISIONS #120), except lines that can't break: tables, headings, links and
  badges, HTML and code blocks.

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
- The server binds to 127.0.0.1 only (except opt-in `pnpm dev:lan`, PLAN §6, which needs the user's go-ahead). Never
  pass user input to a shell; spawn ffmpeg with an args array.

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
