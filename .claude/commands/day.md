---
description: Review the current day branch (verify, commit summary, merge check, diff) and ask to approve and merge
---

Run the end-of-day review for the current branch. Follow these steps in order and stop at the first problem.

1. **Branch and tree.** Confirm the current branch matches `sprint<N>/<day>-<topic>` and the working tree is clean
   (`git status --short` prints nothing). If it's `main`, or the tree has changes, stop and say what you found.

2. **Verify.** Run `pnpm verify`, writing its output to a log file rather than piping it, so the exit code is
   preserved. Report the exit code, the unit and e2e test counts, and the number of lines containing "warning"
   (case-insensitive). Any non-zero exit or any warning stops the review: show the relevant lines.

3. **Commits.** List `git log --oneline main..HEAD` with each commit's files changed and lines added/removed
   (`git show --shortstat`). Flag any commit over ~10 files or ~300 hand-written lines, and any commit that mixes
   unrelated changes. Call out generated files (the lockfile) separately.

4. **Merge check.** Run `git merge-tree --write-tree main HEAD` and report whether the branch merges into `main`
   cleanly.

5. **Diff.** Open the diff pane for the whole branch so the user can review it.

6. **Summary.** Give a short table of the commits, what each changed, and anything the user should look at closely.
   Name the next day from `docs/ROADMAP.md`. Ask whether to approve and merge.

On approval, and only then:
- `git checkout main && git merge --no-ff <branch> -m "Merge branch '<branch>'" -m "<one-line summary>"`
- delete the merged branch with `git branch -d <branch>`
- run `pnpm clean:temp` and report what it removed
- create the next day's branch from `main`, named from the roadmap

Never use `--no-verify`, never force-push, and never merge without the user's explicit approval.
