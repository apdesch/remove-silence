---
paths:
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.mjs"
---

# Code style

The goal is code that reads as if the user wrote it. ESLint enforces most of it: arrow functions, no classes, `FC`
components, one default export declared first and exported last, plain types (no `as`, `as const`, `satisfies`, `!`,
`keyof`, `T["a"]`, `typeof` in types), 80 columns, at most three parameters, no nested ternaries, no mutated arguments,
a blank line around each multi-line top-level declaration, function size and complexity, and sorted imports. These are
the parts it can't check:

- A file has exactly its default export's name (`findSilentRuns.ts`), and folders are lowercase. Tests mirror their
  file, one per source file. Only repo-wide checks (`codeMap.test.ts`) are named for what they check.
- Files and functions do one job: state and handlers in `use*.ts` hooks, UI sections in small components, pure logic in
  `lib/`. Coordinators read like `storeUpload`: named steps, each with its one-line early return.
- A constant or helper stays in the module that uses it, until two or more need it or it's a tested domain unit
  (timing, security, parsing at a boundary).
- Write a named type and annotate. Zod schemas are `z.ZodType<Named>`. Domain data in `lib/` is `readonly`.
- Simple `if` on one line. Few ternaries: early returns, and `&&` in JSX. Clear, written-out names. No module-level
  `let`.
- Comments only state a *why* the code can't show, never a *what*. No JSDoc.
- No unused code or dependencies (`pnpm knip`). Add a dependency in the commit that first uses it, at an exact version.
