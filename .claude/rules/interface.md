---
paths:
  - "app/**/*.tsx"
  - "app/**/*.css"
  - "components/**"
---

# Interface

`docs/DESIGN_SPEC.md` has the colors, sizes, components and copy. Read the part you're working on.

- Fail gracefully (DESIGN_SPEC §13): never show `NaN`, `undefined`, `Infinity` or a raw error. Every view has a default
  state.
- No needless re-renders: memoize derived data, and keep hot paths lean.
- Shared markup becomes a tiny component (`PlayheadMarker.tsx`), never a module of class names. A long Tailwind class
  list goes in a named single-string constant (`triggerClassName`).
