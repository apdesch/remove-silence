# Tooling: skills, agents and helpers

What AI tooling has been used to build Remove Silence, what has been created for the project, and what's recommended.
Update this file whenever a skill, agent, hook or command is created or adopted.

## Created for this project

| Tool | What it does |
|---|---|
| Git hooks (`.githooks/`) | pre-commit: typecheck, lint, knip, unit tests. pre-push: full `pnpm verify`, failing on any build warning. Enabled by `pnpm install`. |
| GitHub Actions (`.github/workflows/verify.yml`) | The pre-push checks on GitHub: `pnpm verify` on every push to `main` and every pull request, on Ubuntu with ffmpeg and Playwright's Chromium, failing on any build warning. Uploads the Playwright report when a run fails. |
| Kanban board ([GitHub Projects](https://github.com/users/apdesch/projects/1)) | Every issue as a card: Backlog → Ready (Friday triage) → This sprint (Monday planning) → In progress → In review → Done, with Priority (P0–P3), Size (S–XL) and a weekly Sprint iteration. Linking a pull request moves its issue to In review; merging or closing moves it to Done. |
| Issue forms and pull request template (`.github/`) | Jira-style issue forms with required sections. Feature: summary, problem, how it works now, proposal, work needed, risks, project rules, acceptance criteria, open questions, attachments. Bug: summary, steps, expected, actual, severity, environment, attachments. The pull request template asks for the issue it closes, what changed, how it was tested, screenshots for UI. |
| `nle-formats` skill (`.claude/skills/nle-formats/`) | Rules for the Premiere FCP7 XML, Resolve FCPXML, Final Cut Pro FCPXML, OpenTimelineIO and Avid EDL exporters, plus a testing checklist. Claude Code uses it whenever export work matches its description. Every rule is tagged **[spec]** until an import into the real NLE confirms it as **[verified]**. |
| `/backlog` skill (`.claude/skills/backlog/`) | Files an idea or open discussion as a GitHub issue (the Phase 2 backlog) in the house style, checks for an existing issue first, and shows it for approval before filing. |
| `/roadmap` skill (`.claude/skills/roadmap/`) | Read-only status: the phase, sprint, day and branch, the task in progress, and every task left on the roadmap, matched against the commit history. |
| `pnpm worklet` (`scripts/buildWorklet.ts`) | Bundles the tape AudioWorklet with rolldown into `public/worklets/tape.js` (not committed). Runs before `dev` and `build`; Turbopack compiles workers but not worklets. |
| `/day` command (`.claude/commands/day.md`) | End-of-day review: checks the branch and tree, runs `pnpm verify` without piping away the exit code, counts warnings, summarizes commits and sizes, checks the merge into `main` and opens the diff. After approval it pushes the branch, opens or updates its pull request and waits for CI; the user merges on GitHub. |

No custom agents have been created. The project's rules live in
[CLAUDE.md](../CLAUDE.md), which Claude Code loads in every session, and in `docs/` (plan, spec, roadmap, decisions).

## Used while building

| Tool | Used for |
|---|---|
| Claude Code file and shell tools | All code, docs, git, `pnpm verify`, running ffmpeg |
| Web search | Researching Resolve's Remove Silence and standalone apps (Recut, TimeBolt, AutoCut) |
| Design canvas (claude.ai artifact) | The three layout designs in light, dark and mobile, the theme gallery, the settings menu and the shortcut editor |
| Rendered page (claude.ai artifact) | A viewable copy of [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) |

No subagents and no installed skills or plugins have been used for the app. Both artifacts are private to the account
that created them.

## Planned in the roadmap

| Tool | When | Purpose |
|---|---|---|
| `/security-review` | Sprint 2 review, Sprint 4 review | Review server routes, uploads and exports |
| `/code-review` | Sprint 4 review | Correctness review before release |
| `run` skill + `.claude/launch.json` | Sprint 3, Monday | Open the app in the preview pane to try each UI commit |
| Verify `nle-formats` rules | Sprint 4 | Import each export into Premiere, Resolve and Avid and mark confirmed rules **[verified]** |

## Recommended to create

Nothing outstanding. Revisit when a task keeps repeating or a process keeps being explained again.
