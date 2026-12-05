---
name: commit
description: Make one git commit in this repo the house way - one concern, the diff shown and approved first, the noreply email and attribution, hooks never skipped. Use whenever you're about to commit, or when the user types /commit.
---

# Commit

One commit per run. Approval for one commit never carries over to the next.

## 1. Scope

- **One concern:** one feature, fix, optimization or doc change, with its tests. A stray typo fix is its own commit.
- **Size:** under ~10 files and ~300 hand-written lines. Call out generated files (the lockfile) separately.
- **Goes with it, in the same commit:**
  - a `docs/CODE_MAP.md` line for each file added, renamed or removed
  - `docs/SYSTEM_DESIGN.md` or `docs/TIMELINE.md` when a flow, route, pipeline step, formula or timeline behavior
    changes
  - a `docs/DECISIONS.md` entry for a notable decision (2–4 lines: chose, considered, why)
  - one line under `[Unreleased]` in `CHANGELOG.md` when people using the app would notice it
  - `README.md` when its text no longer matches the app or an issue it mentions closes, and a retake of only the
    screenshots that show what changed (made the way the others were: same footage, crop, size and caption style)
  - a dependency added at an exact version, only in the commit that first uses it

## 2. Show and ask

- Show `git status --short`, `git diff --stat` and the diff (or open the diff pane), with the planned message.
- **Message:** Conventional Commits, plain words, what changed (`fix(upload): keep the drop zone's error visible`).
  A body only when the why isn't obvious.
- Wait for the user's explicit approval. If they ask for changes, make them and show the diff again.

## 3. Commit

- Stage this concern's files by name, never `git add -A` when other work is in the tree.
- **Other uncommitted work** is fine for the code-map check, which reads only tracked and staged files. If that work
  would fail typecheck, lint or tests, set it aside so the hooks test exactly this commit:
  `git stash push --keep-index --include-untracked`, commit, then `git stash pop`, and confirm the stash list is
  empty afterward.
- Commit with the noreply email, ending with the attribution line from Claude Code's instructions:

  ```bash
  git -c user.email=1755763+apdesch@users.noreply.github.com commit -m "<type>(<scope>): <subject>" \
    -m "Co-Authored-By: <the attribution line>"
  ```

- **The pre-commit hook** runs typecheck, lint, knip and unit tests. If it fails, fix the cause, re-stage and commit
  again. Never `--no-verify`. Never amend or rebase a commit that's been pushed.

## 4. Report

One line: the short hash and subject. Then the next commit's plan, if there is one.
