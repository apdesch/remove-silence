# Tooling: skills, agents and helpers

What AI tooling has been used to build Remove Silence, what has been created for the project, and what's recommended.
Update this file whenever a skill, agent, hook or command is created or adopted.

## Created for this project

**None yet.** No custom skills, agents, hooks or slash commands have been created. The project's rules live in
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
| `nle-formats` project skill | Sprint 4 | Capture the FCP7 XML, FCPXML and EDL rules verified against real NLEs, so later edits don't break imports |

## Recommended to create

1. **A pre-commit check hook** (Claude Code hook in `.claude/settings.json`). Before any `git commit`, it runs
   `pnpm verify` and blocks the commit if verify fails or the build prints warnings. This automates two checks that are
   currently done by hand: a piped command once hid a failing exit code, and build warnings once went unnoticed because
   `verify` still passes when the build warns.
2. **The `nle-formats` skill** from the roadmap, created as soon as the first exporter is verified in an NLE.
3. **A `/day` slash command** (optional) that runs the day-branch routine: confirm a clean tree, run verify, list the
   branch's commits with sizes, and open the diff for review. It saves a few steps each day but isn't essential.
