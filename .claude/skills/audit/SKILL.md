---
name: audit
description: Review the project and report findings to decide on - security, code review, performance, anti-patterns, docs, dependencies, accessibility, or a full audit. Never fixes anything. Use when the user asks for an audit or review of the project, or types /audit.
argument-hint: <optional: security | code | performance | patterns | docs | dependencies | accessibility | full>
---

# Audit the project

**This skill never changes the project's code, docs or dependencies.** It reports; every fix is decided by the user
and goes through the normal flow (an issue, a branch, `/commit`).

## 1. Ask which audit

Unless the user named one, offer these (several can be picked):

| Audit | What it checks |
|---|---|
| **Security** | Runs the built-in `/security-review`: routes behind `withLocalGuard`, input to ffmpeg as an args array, upload limits, the localhost binding |
| **Code review** | Runs the built-in `/code-review` on a branch or folder: bugs and broken rules (CLAUDE.md, `.claude/rules/`) |
| **Performance** | Re-renders, memoized derived data, hot paths (timeline painting, analysis), memory on a long file, bundle size |
| **Patterns** | Anti-patterns judged by real harm, not by difference from convention, like the v1.0.0 postmortem |
| **Docs** | Claims checked against the code, repetition, stale sections, CODE_MAP gaps |
| **Dependencies** | Unused (`pnpm knip`), heavy for what they do, replaceable by a few lines; versions go to `/update` |
| **Accessibility** | Names and roles, keyboard reach, focus order, contrast in light and dark, touch target sizes |
| **Full** | All of the above, in that order |

## 2. Look

- Read only what each check needs: search first (`grep`, `git`), then the matching lines, not whole files.
- Measure where a claim needs a number (a profile, a count, a size) rather than guessing.
- For each candidate, confirm it in the code before calling it a finding.

## 3. Report

- One table per audit: **finding**, **harm** (what breaks, for whom, how likely), **proposed fix**, **size**
  (patch, minor, internal), and the **file:line**.
- Then **checked and fine**: what was looked at and needed nothing, in one line each, so the user sees the coverage.
- Most severe first. Say plainly when there's nothing worth fixing.

## 4. Close

Ask which findings to act on: file them with `/backlog`, fix them in the current milestone, or leave them. Change
nothing until the user decides.
