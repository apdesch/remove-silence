@AGENTS.md

# Remove Silence: working rules

- `docs/PLAN.md` and `docs/DESIGN_SPEC.md` are the source of truth. Change the doc first (with approval), then the code.
- Record every notable decision (product, architecture, tooling or code rules) in `docs/DECISIONS.md`: what we
  chose, what we considered, and why. Brief entries, newest last.
- Code style (PLAN.md §3, mostly enforced by ESLint):
  - Arrow functions only. No classes.
  - Declare first, then export: `const makeFile = () => {}; export default makeFile;`. Helper modules use `export { a, b }`.
  - Simple `if` on one line: `if (!file) return null;`. If it won't fit, name the condition first
    (`const isLocked = …; if (isLocked) return document;`) instead of breaking the line.
  - Lines are at most 80 columns (URLs, regexes and `eslint-disable` comments excepted).
  - Object literals with 2+ properties put one property per line. `[{` and `}]` may hug.
  - No trailing commas, ever.
  - An arrow function whose body doesn't fit beside the `=>` gets braces and `return`, never a
    bare expression on the next line.
  - Clear, written-out names (`appendEmoji(text)`, not `f()` or `mk()`). `ctx` is acceptable.
  - Prefer `map`/`filter` for simple transforms. Use `for...of` when a loop reads clearer than `reduce` or index
    tricks, or on hot paths. Mutating local variables inside a function is fine (`let`, `push` onto a local result);
    never mutate arguments or shared data. Module-level `let` stays banned. Don't force a `while` loop.
  - Short, rare comments. No JSDoc.
  - Functions do one job. A coordinator's job is running named steps in order (see `storeUpload`). Lint caps app
    functions at 20 lines, 8 statements and complexity 8; tests are exempt.
  - Write coordinators like `storeUpload`: each step is a named function, followed by its one-line early return,
    with a blank line between steps. Detail (validation, cleanup, building objects) lives inside the steps.
- Performance: no needless re-renders; memoise derived data; keep hot paths lean.
- Fail gracefully (DESIGN_SPEC.md §13): never show `NaN`, `undefined`, `Infinity` or raw error strings; every view has a
  default state.
- No unused code or dependencies (`pnpm knip`). Add a dependency only in the commit that first uses it. Pin exact versions.
- Git hooks enforce the checks: pre-commit runs typecheck, lint, knip and unit tests; pre-push runs `pnpm verify` and
  fails on any build warning. Never bypass them with `--no-verify`. Still run `pnpm verify` before proposing a commit. **Never commit without showing the user the diff and getting approval.**
- Small, easy-to-review commits: one concern each, aiming for under ~10 files and ~300 hand-written lines. Split
  milestones into several commits. Generated files (lockfile) are called out so they can be skimmed.
- Never mix unrelated changes. A stray typo fix or a one-token colour tweak is its own commit. Related work belongs together
  ("add theme menu + toggle that applies it + its unit tests" is one commit; "add theme menu, fix typo" is two).
- A commit is one completed feature, bug fix or optimisation. Real timestamps. Work follows `docs/ROADMAP.md`: one branch
  per day (`sprint<N>/<day>-<topic>`), the user reviews each commit, then it's merged into `main` with `--no-ff`.
  After each merge, run `pnpm clean:temp` to remove test leftovers from the temp folder.
- Server binds to 127.0.0.1 only. Never pass user input to a shell; spawn ffmpeg with an args array.
