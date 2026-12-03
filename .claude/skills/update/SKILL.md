---
name: update
description: Check the dependencies for security fixes and new versions worth having, read what changed, and recommend what to update and why. Never updates anything itself. Use when the user asks about outdated packages, a new Next.js or React version, security advisories, or types /update.
argument-hint: <optional: a package to look at, e.g. next>
---

# Check for updates

**This skill never changes package.json, the lockfile or any code.** It recommends; an agreed update is its own
branch and commit (`/commit`), at an exact version, with the tests run.

## 1. Gather

- **Security:** `pnpm audit --json`: every advisory with its severity, the affected package (direct or through
  another), and the first fixed version.
- **New versions:** `pnpm outdated --format json` for direct dependencies: current, wanted and latest.
- Skip patch releases with nothing notable unless they fix a security advisory.

## 2. Read what changed

For each security fix, each minor or major release, and any package the user named:

- The release notes or changelog between the current and latest version (the package's GitHub releases, or the
  CHANGELOG in `node_modules` after a dry look at the registry with `pnpm view <pkg> versions`).
- **Next.js:** the version-matched guides in `node_modules/next/dist/docs/` and the official upgrade guide; check
  that React, React DOM and TypeScript's types match the new version (AGENTS.md).
- Search this repo for the APIs the notes change or deprecate, so the risk is about this code, not in general.

## 3. Recommend

One table, security fixes first:

| Package | Current → latest | Kind | What's in it for this app | Breaking changes here | Risk | Recommendation |
|---|---|---|---|---|---|---|

- **Kind:** security, patch, minor or major.
- **Recommendation:** update now (security, or a clear gain at low risk), update later (worth it, needs its own
  branch and testing), or skip (nothing useful, or the cost outweighs it), each with a one-line reason.
- For a major upgrade, list the steps it would take (codemods, config, tests to watch) and its size.

## 4. Close

Ask which updates to do. Each agreed one: its own `internal/update-<package>` branch, the exact version, the
affected tests and a full `pnpm verify`, then `/commit` and `/day`. Nothing changes until the user says so.
