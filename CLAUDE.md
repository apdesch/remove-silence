@AGENTS.md

# Remove Silence: working rules

## Docs
- `docs/PLAN.md` and `docs/DESIGN_SPEC.md` are the source of truth. Change the doc first (with approval), then the
  code.
- A change to a flow, route, pipeline step, formula or timeline behavior updates `docs/SYSTEM_DESIGN.md` or
  `docs/TIMELINE.md` in the same commit.
- Every notable decision (product, architecture, tooling, code rules) gets a 2–4 line entry in `docs/DECISIONS.md`:
  what we chose, what we considered, why. Newest last.
- Every file gets one plain line in `docs/CODE_MAP.md`, added, changed or removed with the file (a unit test checks).

## Code style
The goal: code that reads as if the user wrote it. ESLint enforces most of this.
- Arrow functions only, no classes. Components are typed with `FC`: `const SiteHeader: FC<SiteHeaderProps> = …`.
- One default export per module, declared first and exported last. Named exports only for types and names Next.js
  requires. A file has exactly its default export's name (`AppShell.tsx`, `findSilentRuns.ts`); folders are
  lowercase.
- Tests mirror their file (`findSilentRuns.test.ts`), one per source file; only repo-wide checks
  (`codeMap.test.ts`, `routesUseGuard.test.ts`) are named for what they check.
- A constant lives in the module that uses it. It gets its own module only when two or more modules need real data
  or configuration (theme tokens, a storage key, defaults). Shared markup or styling becomes a tiny component
  (`PlayheadMarker.tsx`), never a module holding a class string. Constants are camelCase.
- Plain types, no tricks: no `as`, `as const`, `satisfies`, non-null `!`, or derived types (`Extract`, `ReturnType`,
  `keyof`, `T["a"]`, `typeof` in types). Write a named type and annotate; zod schemas are `z.ZodType<Named>`.
  `readonly` types for domain data in `lib/`; plain types for props and state.
- Simple `if` on one line: `if (!file) return null;`. If it won't fit, name the condition first.
- Few ternaries: early returns, or `&&` in JSX. A ternary picks between two simple values, never nested.
- Lines at most 80 columns (URLs, regexes, class strings and `eslint-disable` comments excepted). Short objects (up
  to 3 simple properties) on one line; otherwise one property per line. Trailing commas on every multi-line list.
- An arrow body that doesn't fit beside the `=>` gets braces and `return`.
- At most three parameters; more go in one object with a named type.
- Clear, written-out names (`appendEmoji(text)`, not `f()`); `ctx` is fine.
- Prefer `map`/`filter`; use `for...of` when clearer or on hot paths. Local mutation is fine; never mutate arguments
  or shared data. No module-level `let`.
- Comments only state a *why* the code can't show (a browser or ffmpeg quirk, a floating-point trap, a decided
  trade-off), never a *what*. No JSDoc.
- Files and functions do one job. Split a component that collects jobs: state and handlers into `use*.ts` hooks, UI
  sections into small components, pure logic into `lib/`; what's left wires them (`TimelineTrack.tsx`).
- Coordinators read like `storeUpload`: named steps, each followed by its one-line early return, a blank line
  between steps. Lint caps logic (`.ts`) at 20 lines, 8 statements, complexity 8; components and tests are split by
  meaning instead.
- Long Tailwind class lists go in a named single-string constant (`triggerClassName`).

## Product rules
- **Timecode never drifts (strict).** Every length, position and timecode comes from exact counts held as integer
  frames: decoded samples for audio (ffmpeg's decode, MP3 padding removed), the video track's own packet count for
  video. Never use the container's duration or the browser's media clock when an exact count exists. Audio-only
  playback streams ffmpeg's decoded WAV. Any timing change ships with a test pinning exact values.
- Fail gracefully (DESIGN_SPEC §13): never show `NaN`, `undefined`, `Infinity` or raw errors; every view has a
  default state.
- Performance: no needless re-renders, memoize derived data, keep hot paths lean.
- The server binds to 127.0.0.1 only (except opt-in `pnpm dev:lan`, PLAN §6, which needs the user's go-ahead). Never
  pass user input to a shell; spawn ffmpeg with an args array.
- No unused code or dependencies (`pnpm knip`). Add a dependency in the commit that first uses it, at an exact
  version.

## Workflow
- **Never commit without showing the user the diff and getting approval.**
- Work follows `docs/ROADMAP.md` and its GitHub milestones, one branch per piece of work, named for its release
  (`v1.1.0/waveforms`) or `internal/<topic>`. Commit as you go: show each small commit's diff, get approval, commit,
  start the next.
- A commit is one completed feature, bug fix or optimization, with its tests: one concern, under ~10 files and ~300
  hand-written lines, with real timestamps. Unrelated changes never mix (a stray typo fix is its own commit). Call
  out generated files.
- A change people using the app would notice (a feature, a fix, a new limit) adds one line under `[Unreleased]` in
  `CHANGELOG.md`, in the same commit. A release turns that section into the version's notes.
- Git hooks run the checks (pre-commit: typecheck, lint, knip, unit tests; pre-push: `pnpm verify`, failing on build
  warnings). Never use `--no-verify`.
- When a branch is done, `/day` pushes it and opens its pull request (`Closes #N`); the user merges on GitHub
  once CI is green. Never merge a pull request yourself. After each merge, run `pnpm clean:temp`.
- **Spend the user's usage carefully** (Claude Pro, 5-hour limits): run only the affected tests while working and
  the full `pnpm verify` once before the day's review; keep output and messages short; don't re-read files already
  in context; put nice-to-haves in the backlog.
