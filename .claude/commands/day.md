---
description: Review the current branch (commit summary, merge check, diff), then push it (the hook verifies) and open or update its pull request
---

Run the review for the current branch. Follow these steps in order and stop at the first problem.

1. **Branch and tree.** Confirm the current branch matches `v<version>/<topic>` or `internal/<topic>` and the
   working tree is clean (`git status --short` prints nothing). If it's `main`, or the tree has changes, stop and
   say what you found.

2. **Verify.** Don't run `pnpm verify` here: the pre-push hook runs it when the branch is pushed, or skips it when
   this exact tree already passed. Say whether the tree already passed (its tree hash, `git rev-parse
   HEAD^{tree}`, matches `.git/verified-tree`). If the push's verify fails, the push stops: show its output.

3. **Commits.** List `git log --oneline main..HEAD` with each commit's files changed and lines added/removed
   (`git show --shortstat`). Flag any commit over ~10 files or ~300 hand-written lines, and any commit that mixes
   unrelated changes. Call out generated files (the lockfile) separately.

4. **Merge check.** Run `git merge-tree --write-tree main HEAD` and report whether the branch merges into `main`
   cleanly.

5. **Diff.** Open the diff pane for the whole branch so the user can review it.

6. **Summary.** Give a short table of the commits, what each changed, and anything the user should look at closely.
   Name the next open issue in the branch's milestone. Ask whether to open the pull request.

On approval, and only then:
- `git push -u origin <branch>` (the pre-push hook runs the full verify)
- if the branch has no pull request yet (`gh pr view --json url` fails), open one with
  `gh pr create --base main --title "<milestone>: <topic>" --body-file <file>`, following
  `.github/pull_request_template.md`: `Closes #N` for each issue the branch finishes, what changed, how it was tested,
  screenshots for UI. Otherwise the push has already updated it; say so.
- move each issue it closes to In review: `pnpm card <issue> "In review"`
- wait for CI (`gh pr checks --watch`) and report the result with the pull request's link
- the user merges it on GitHub with a merge commit (the same as `--no-ff`), or types `/merge`, only when CI is green

After the user says it's merged:
- confirm with `gh pr view <number> --json state` that it's `MERGED`; if not, say so and wait
- then tidy up exactly as `/merge` step 5 does: update `main`, delete the merged branch locally and on GitHub and any
  other merged local branch, run `pnpm clean:temp`, and name the next issue

Never use `--no-verify`, never force-push, and never merge a pull request unless the user runs `/merge`.
