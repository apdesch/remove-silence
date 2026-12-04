---
name: merge
description: Merge a pull request for the user - show it first, stop if it isn't ready, ask once, merge with a merge commit, then delete the branch and tidy up. Only the user can start it by typing /merge.
argument-hint: <optional: pull request number; defaults to the current branch's>
disable-model-invocation: true
---

# Merge a pull request

The user typing `/merge` is their permission to merge this one pull request; it never carries over to another.
Outside this skill, never merge.

## 1. Show it

- The pull request: the number given, or the current branch's (`gh pr view --json number`).
- `gh pr view <n> --json number,title,url,state,isDraft,mergeable,mergeStateStatus,headRefName,baseRefName,body,commits,additions,deletions,changedFiles,statusCheckRollup`
- Show: title and link, the issues it closes (the `Closes #N` lines in its body), the commits, files changed (with lines added and removed), the
  `verify` check's result, and whether GitHub says it can merge. Open the diff pane for it.

## 2. Stop if it isn't ready

Don't merge, and say why, when any of these is true:
- `verify` failed or is still running
- it has conflicts, or GitHub says it's blocked
- it's a draft, already merged or closed
- its base isn't `main`

## 3. Ask once

"Merge #<n> into `main` with a merge commit?" Merge only on a clear yes.

## 4. Merge

`gh pr merge <n> --merge`, a merge commit (the same as `--no-ff`). **Never `--admin`**, never squash or rebase, so
branch protection and the required `verify` check always apply. Confirm with `gh pr view <n> --json state,mergedAt`.

## 5. Tidy up

After every merge, this one or one the user made on GitHub:
- `git checkout main && git pull --ff-only`
- delete the merged branch locally (`git branch -d <branch>`) and on GitHub (`git push origin --delete <branch>`,
  skipped if it's already gone); the pre-push hook skips the verify for deletions
- delete any other local branch already merged into `main` (`git branch --merged main`), the same way; never one
  with unmerged work
- run `pnpm clean:temp` and report what it removed
- check each closed issue's card reached Done (GitHub moves it); if not, `pnpm card <issue> Done`
- run `pnpm board` and report its corrections; the next issue is the top of its queue. Offer to start its branch
  from the issue
  (`gh issue develop <n> --name <branch> --base main --checkout`), then move it to In progress
  (`pnpm card <n> "In progress"`)
