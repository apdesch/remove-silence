# Tooling

The tools, skills and helpers used to build Remove Silence. Update this file when one is created or adopted.

## Created for this project

| Tool | What it does |
|---|---|
| Git hooks (`.githooks/`) | pre-commit: `pnpm verify:quick` (typecheck, lint, knip and unit tests at once). pre-push: full `pnpm verify`, failing on any build warning; skipped for pushes that only delete branches or send tags, and when the pushed tree already passed a full verify here (recorded in `.git/verified-tree`). Enabled by `pnpm install`. |
| CI (`.github/workflows/verify.yml`) | The pre-push checks on GitHub for every pull request and push to `main`, as parallel jobs on Ubuntu with ffmpeg: the quick checks, and one e2e job per device with its browser. System packages are cached (ffmpeg's per runner image, each browser's per image and Playwright version), set up by `.github/actions/`. A last job named `verify`, the one branch protection requires, passes only when all of them do. Uploads each device's Playwright report on failure. |
| [Kanban board](https://github.com/users/apdesch/projects/1) | Every issue as a card: Backlog (no scheduled milestone) → Ready (triaged into a milestone) → Up next (the current milestone) → In progress (its branch exists) → In review (pull request open) → Done, with Size; priority is a P0–P3 label. Anyone can move cards on any day; `pnpm board` (run before every task) puts back cards the work doesn't support, makes Up next's order its priority and sorts Ready; `pnpm card` moves one card. A Sprint field holds weekly sprints (Monday to Sunday); `pnpm sprint` puts issues in one. |
| Docs tests (`tests/unit/docsReferences.test.ts`, `tests/unit/docsFacts.test.ts`) | Fail when a doc names a file, command, link, section or decision that doesn't exist, or lists a shortcut, color or version the code disagrees with. |
| US English test (`tests/unit/usEnglish.test.ts`) | Fails on common British spellings in any file, including inside code names. |
| Issue forms and PR template (`.github/`) | Feature and bug forms with required sections; the PR template asks for the issue it closes, what changed, which docs changed, how it was tested and screenshots. |
| `/day` (`.claude/commands/day.md`) | End-of-day review: commit sizes, merge check, diff; then pushes the branch (the hook verifies, or skips a tree that already passed), opens its pull request and waits for CI. |
| `/verify-devices` skill | `pnpm verify:devices`: every e2e test on desktop, the Pixel and the iPhone, beyond the device tests `pnpm verify` runs on phones. `/qa` runs it for layout, touch and playback changes, and `/release` before tagging. |
| `/commit` skill | One commit the house way: one concern, the diff approved first, the noreply email and attribution, hooks never skipped. |
| `/qa` skill | Checks a UI change before it's shown: production build, screenshots at 1440, 820 and 390 px, spacing and layout against DESIGN_SPEC, and each new interaction driven step by step (before, during and after shots, cursor, frame times). |
| `/design` skill | A design discussion for a proposed feature: the problem, options with trade-offs, scope and spec checks, a flow and a mockup, then an issue draft. Never changes the project. |
| `/flow` skill | A Mermaid chart of a user flow, data flow or architecture, in the docs' plain style, with no HTML entities. Never changes the project. |
| `/mockup` skill | A mockup as ASCII, a working HTML example in the app's theme, or an image, at desktop and phone widths. Never changes the project. |
| `/audit` skill | A review of your choice (security, code, performance, patterns, docs, dependencies, accessibility or full) reported as findings to decide on. Never fixes anything. |
| `/explain` skill | Walks through one part of the app: what it does, the files in order, how data moves, the key function, and why it's built that way. Read-only. |
| `/backlog` skill | Files an idea as a sectioned GitHub issue after approval, checking for an existing one first. |
| `/release` skill | Ships a milestone: the version on the size scale, its CHANGELOG section, the release pull request, then the tag and GitHub release after the merge. |
| `/merge` skill | Merges a pull request only when the user types `/merge`: shows it, stops unless `verify` passed and it merges cleanly, asks once, merges with a merge commit, then deletes merged branches. |
| `/stats` skill | The project's numbers in a grid: size, tests, commits, pull requests, issues, releases, and hours estimated from commit times. Read-only. |
| `/update` skill | Checks for security fixes and new dependency versions, reads what changed, and recommends update now, later or skip. Never updates anything itself. |
| `/roadmap` skill | Read-only status: the branch, the current milestone and its issues, and the releases after it. |
| `/standup` skill | The morning standup: what shipped since the last working day, the sprint's progress, what's waiting on the user, and a plan for today; starts the top issue once the plan is approved. |
| `/sprint` skill | Plans each week: a review of the last sprint, a short retro, then a goal and the week's issues sized to the last sprint's pace, applied to the board only after approval. |
| `nle-formats` skill | Format rules for the editor exports, each tagged **[spec]** or **[verified]** by a real import. |
| `pnpm worklet` (`scripts/buildWorklet.ts`) | Bundles the tape AudioWorklet into `public/worklets/tape.js` before `dev` and `build` (Turbopack doesn't compile worklets). |
| `pnpm setup:system` (`scripts/setupSystem.ts`) | Checks for ffmpeg/ffprobe 6+ and mkcert, shows this system's install command and runs it after a yes; only reports in CI. |
| `pnpm dev:lan` (`scripts/startLan.ts`) | HTTPS on the network address for phone testing, with a per-run sign-in link; `--touch-debug` draws touches for screen recordings. |
| `.claude/launch.json` | Opens the app in Claude Code's preview pane. |

No custom agents. The rules live in [CLAUDE.md](../CLAUDE.md), loaded every session, in `.claude/rules/`, loaded with the
files they cover, and in `docs/`.

## Used while building

| Tool | Used for |
|---|---|
| Claude Code file and shell tools | All code, docs, git, `gh` and ffmpeg |
| `/security-review` and `/code-review` | Sprint 2 and Sprint 4 reviews |
| Web search | Researching similar apps and each editor's import rules |
| Claude's browser pane | Trying UI changes and screenshots at phone, tablet and desktop widths |
| claude.ai artifacts | Layout designs, the theme gallery, mockups and a rendered copy of [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) |
