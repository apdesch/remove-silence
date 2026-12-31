---
name: release
description: Ship a milestone as a version - pick the number on the size scale, write its CHANGELOG section, open the release pull request, then tag and publish the GitHub release after the user merges (or runs /merge). Use when a milestone's issues are done, or when the user types /release.
argument-hint: <milestone, e.g. 1.1.0>
---

# Release a milestone

Each step that changes GitHub or git waits for the user's approval. Never merge a pull request unless the user runs
`/merge`.

## 1. Check it's ready

- On `main`, up to date (`git pull --ff-only`), clean tree.
- `/verify-devices` passes on `main`: CI runs only the device tests on the phones, so this is the full device run.
- **The docs are true:** run `/audit docs`, and fix what it finds before the release commit.
- The milestone's issues: `gh issue list --milestone "<title>" --state all --json number,title,state`. Every one
  closed, or the user agrees to move what's left to another milestone.
- **The number**, by size (DECISIONS #100): **patch** for copy and bug fixes, **minor** for small features, **major**
  for big ones. If the closed issues don't match the milestone's number (a feature in a patch), say so and agree the
  number with the user first.

## 2. The release commit

On a branch named `v<version>/release`:

- **CHANGELOG.md:**
  - rename `## [Unreleased]` to `## [<version>] - <today, YYYY-MM-DD>`, add a new empty `## [Unreleased]` above it
  - a one-line intro under the heading saying what the release is for (the milestone's goal)
  - group its lines under `### Added`, `### Changed`, `### Fixed`; check every user-visible closed issue has a line
  - carry `### Known issues` forward from the last version, dropping what this release fixed
  - links at the bottom: `[Unreleased]` compares `v<version>...HEAD`; add `[<version>]` comparing the previous tag
    to `v<version>`
- **package.json:** `"version"`.
- **docs/ROADMAP.md:** mark the milestone's row done.
- Show the diff, commit `chore: release v<version>` with `/commit`, then open the pull request with `/day`.
- **Wait for CI to pass** (`gh pr checks --watch`) and tell the user it's ready; GitHub blocks the merge until it
  passes.

## 3. Tag and publish

After the user says it's merged:

- `git checkout main && git pull --ff-only`; confirm package.json shows the new version and find the merge commit.
- Extract the version's CHANGELOG section (heading excluded) to a notes file in the scratchpad.
- Show the user the commands and the notes, and wait for approval; a pushed tag is meant to be permanent:

  ```bash
  git tag -a v<version> <merge commit> -m "Remove Silence v<version>"
  git push origin v<version>
  gh release create v<version> --title "Remove Silence v<version>" --notes-file <notes> --verify-tag --latest
  ```

- Confirm with `gh api repos/{owner}/{repo}/releases/latest --jq .tag_name`.
- Close the milestone: `gh api -X PATCH repos/{owner}/{repo}/milestones/<number> -f state=closed`.

## 4. Report

The release link, the tag's commit, and the next milestone from the ROADMAP table. Offer to make that milestone
current: its open issues move from Ready to Up next (`pnpm card <issue> "Up next"`).
