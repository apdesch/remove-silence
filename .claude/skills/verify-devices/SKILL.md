---
name: verify-devices
description: Run every end-to-end test on every device (desktop Chromium, a Pixel 7 and an iPhone 15 on WebKit), not only the device tests pnpm verify and CI run on phones. Use while working on layout, touch, playback or anything WebKit, before showing a UI change (/qa calls it), before /release, or when the user types /verify-devices.
---

# Verify on every device

`pnpm verify` and CI run each end-to-end test once on desktop, and on the phones only the tests that depend on the
device (DECISIONS #126): layout and touch on the Pixel and iPhone, WebKit's playback on the iPhone. This runs the
whole suite on all three, so a device-only break in any test shows up before it ships.

## Run

- `pnpm verify:devices`, writing its output to a log file rather than piping it, so the exit code is preserved. It
  builds the app like `pnpm verify` does, then runs all three projects.
- To check one device: `pnpm verify:devices --project mobile-iphone` (or `mobile-pixel`, `desktop-chromium`).

## Report

- The exit code, and the passed, failed, flaky and skipped counts per device.
- Each failure or flaky test, with its device and the step that failed. A test that fails only on a phone and isn't
  in that phone's list in `playwright.config.ts` is a sign the list is missing it: say so, and propose adding it.
- Flaky WebKit tests follow CLAUDE.md's rule: fix the cause first; when retries turn into guessing, propose a
  workaround.
