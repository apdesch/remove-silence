@AGENTS.md

# Remove Silence: working rules

- `docs/PLAN.md` and `docs/DESIGN_SPEC.md` are the source of truth. Change the doc first (with approval), then the code.
- Keep `docs/SYSTEM_DESIGN.md` and `docs/TIMELINE.md` current: any change to a flow, route, pipeline step, formula or
  timeline behavior updates its diagram or section in the same commit.
- Record every notable decision (product, architecture, tooling or code rules) in `docs/DECISIONS.md`: what we
  chose, what we considered, and why. Brief entries, newest last.
- Code style (PLAN.md §3, mostly enforced by ESLint). The goal: code that reads as if the user wrote it.
  - Arrow functions only. No classes.
  - One default export per module, declared first and exported last: `const makeFile = () => {}; export default makeFile;`.
    Named exports only for types and Next.js-required names.
  - A constant lives in the module that uses it. It gets its own module only when two or more modules need it and it's
    real data or configuration (theme tokens, a storage key, default settings). Shared markup or styling becomes a tiny
    component (`PlayheadMarker.tsx`), never a module that only holds a class string.
  - A file has exactly the name of its default export: `AppShell.tsx`, `useTheme.ts`, `findSilentRuns.ts`.
    Folders are lowercase. Tests mirror the file they cover (`findSilentRuns.test.ts`), one test file per source
    file; only repo-wide checks (`codeMap.test.ts`, `routesUseGuard.test.ts`) are named for what they check.
  - Constants are camelCase, like every other name.
  - Components are typed with `FC`: `const SiteHeader: FC<SiteHeaderProps> = (props) => …`.
  - Simple `if` on one line: `if (!file) return null;`. If it won't fit, name the condition first
    (`const isLocked = …; if (isLocked) return document;`) instead of breaking the line.
  - Plain types, no TypeScript tricks: no `as const`, `as` assertions, `satisfies`, non-null `!`, or derived types
    (`Extract`, `ReturnType`, `keyof typeof`). Write a named type and annotate (zod schemas are typed `z.ZodType<Named>`). `readonly` is welcome. Lint bans `keyof`,
    indexed access (`T["a"]`) and `typeof` in types.
  - Few ternaries: prefer early returns, or `&&` in JSX. A ternary only picks between two simple values; never nested.
  - Lines are at most 80 columns (URLs, regexes, class strings and `eslint-disable` comments excepted).
  - Short objects (up to 3 simple properties) stay on one line when they fit; otherwise one property per line.
    `[{` and `}]` may hug.
  - Trailing commas on every multi-line object, array, import, parameter list and call (Prettier's default).
  - An arrow function whose body doesn't fit beside the `=>` gets braces and `return`, never a
    bare expression on the next line.
  - At most three parameters (lint enforces it). More inputs go in one object with a named type:
    `useSequencePlayback({ mediaRef, isPlaying, regions, cuts, totalFrames, rate })`.
  - Clear, written-out names (`appendEmoji(text)`, not `f()` or `mk()`). `ctx` is acceptable.
  - Prefer `map`/`filter` for simple transforms. Use `for...of` when a loop reads clearer than `reduce` or index
    tricks, or on hot paths. Mutating local variables inside a function is fine (`let`, `push` onto a local result);
    never mutate arguments or shared data. Module-level `let` stays banned. Don't force a `while` loop.
  - `readonly` types for domain data in `lib/`; plain types for component props and state.
  - A comment only states a *why* the code can't show: a browser or ffmpeg quirk, a floating-point trap, a platform
    bridge, or a decided trade-off. Never a *what*: that's the name's job. No JSDoc. Every file gets one plain line in `docs/CODE_MAP.md`, added,
    changed or removed in the same commit as the file (a unit test checks it).
  - Files stay small and do one job, like `lib/`. When a component starts collecting several independent jobs (state,
    handlers, sub-sections of UI), split it by job: state and handlers into `use*.ts` hooks, UI sections into small
    components, pure logic into `lib/`. The component that's left wires them together (`TimelineTrack.tsx`).
  - Functions do one job. A coordinator's job is running named steps in order (see `storeUpload`). Lint caps logic
    (`.ts`) at 20 lines, 8 statements and complexity 8; components (`.tsx`) and tests are exempt and are split by
    meaning, not to satisfy a counter.
  - Write coordinators like `storeUpload`: each step is a named function, followed by its one-line early return,
    with a blank line between steps. Detail (validation, cleanup, building objects) lives inside the steps.
  - Long Tailwind class lists go in a named single-string constant (`triggerClassName`).
- **Timecode never drifts (strict).** Every length, position and timecode comes from exact counts, never an estimate:
  decoded samples for audio (ffmpeg's decode, MP3 padding removed), the video track's own frames for video (packets
  counted while probing), held as integer frames. Never take a length from the container's duration or the browser's
  media clock when an exact count exists. Audio-only playback streams ffmpeg's decoded WAV so the browser plays the
  same samples detection and export use. Any change touching timing ships with a test pinning exact values.
- **Spend the user's usage carefully** (Claude Pro, 5-hour limits). Run only the affected tests while working and the
  full `pnpm verify` once before the day's review. Keep command output to the lines that matter, don't re-read files
  already in context, keep messages short, and put nice-to-haves in the backlog instead of building them on the spot.
- Performance: no needless re-renders; memoize derived data; keep hot paths lean.
- Fail gracefully (DESIGN_SPEC.md §13): never show `NaN`, `undefined`, `Infinity` or raw error strings; every view has a
  default state.
- No unused code or dependencies (`pnpm knip`). Add a dependency only in the commit that first uses it. Pin exact versions.
- Git hooks enforce the checks: pre-commit runs typecheck, lint, knip and unit tests; pre-push runs `pnpm verify` and
  fails on any build warning. Never bypass them with `--no-verify`. Still run `pnpm verify` before proposing commits. **Never commit without showing the user the diff and getting approval.**
- Small, easy-to-review commits: one concern each, aiming for under ~10 files and ~300 hand-written lines. Split
  milestones into several commits. Generated files (lockfile) are called out so they can be skimmed.
- Never mix unrelated changes. A stray typo fix or a one-token color tweak is its own commit. Related work belongs together
  ("add theme menu + toggle that applies it + its unit tests" is one commit; "add theme menu, fix typo" is two).
- A commit is one completed feature, bug fix or optimization. Real timestamps. Work follows `docs/ROADMAP.md`: one branch
  per day (`sprint<N>/<day>-<topic>`). Commit as you go: show each small commit's diff, get approval, commit, then
  start the next. Never let a day's work pile up into one big review. At the end of the day `/day` pushes the
  branch and opens its pull request (`Closes #N` for its issues); the user merges it on GitHub with a merge commit
  once CI is green. Never merge a pull request yourself. After each merge, run `pnpm clean:temp` to remove test
  leftovers from the temp folder.
- Server binds to 127.0.0.1 only (except the opt-in `pnpm dev:lan`, PLAN §6, which needs the user's go-ahead to run). Never pass user input to a shell; spawn ffmpeg with an args array.
