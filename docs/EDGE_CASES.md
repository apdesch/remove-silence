# Edge cases

An audit of what can go wrong, what the app does today, and what to do about it. **Confirmed** means read in the code
or reproduced; **likely** means it follows from how the code works but has no test yet. Fixes go in as small commits,
each with a test, and the row moves to "Handled".

## Fix next (confirmed bugs)

| #   | Case                                                          | What happens now                                                                                                                                                | Fix                                                                                                                                                                   |
| --- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Deleting the last clip after a cut                            | Allowed: the cut list becomes empty and the sequence is 0 frames long, so positions divide by zero (confirmed: `removeCut` has no guard).                       | Refuse to delete the only clip; the bar explains "A cut needs at least one clip".                                                                                     |
| 2   | A file that is all silence, or every clip marked remove       | Ripple delete stays enabled but does nothing; Skip silences and Loop leave Play doing nothing (confirmed: an empty kept list returns the document unchanged).   | Disable Ripple delete with a tooltip "Nothing would be left"; Skip silences plays nothing, so say "Everything is marked for removal" instead of silently not playing. |
| 3   | Playing in a background tab with Skip silences or after a cut | Animation frames stop in hidden tabs, so the jumps stop while audio keeps playing through removed parts (confirmed: jumps run only on `requestAnimationFrame`). | Also check on `timeupdate` (about 4 times a second) when the tab is hidden; seek ahead using the media clock.                                                         |
| 4   | Thousands of silences (long, noisy files)                     | One focusable button per silence and per clip is rendered for the whole file (confirmed), and Tab walks through every one.                                      | Render overlays only for the frames in view; one roving tab stop for the track, arrows move between silences.                                                         |

## Fix soon (likely, needs a test first)

| # | Case | What happens now | Fix |
|---|---|---|---|
| 5 | Very long files (2–3 hours) | Analysis holds 16 kHz float samples: 230 MB per hour mono, 461 MB stereo, plus peaks. Three hours of stereo is about 1.4 GB in the worker. | Stream PCM in chunks into levels and peaks, keeping no full copy; test a 3-hour file's memory. |
| 6 | Maximum zoom on long files | 24 px per frame on a 3-hour audio-only file (100 frames/s) is 26 million px of scroll width. Chrome caps around 33 M, Firefox and Safari much lower. | Cap the zoom by total width (for example 8 M px), not only by px per frame. |
| 7 | Files shorter than one frame or one detection window | Several places divide by the total frames (9 call sites); most guard against 0, not all are tested. | A fixture of 10 ms; every view shows its default state, never NaN. |
| 8 | Variable frame rate video (phone recordings) | The length comes from counted packets and an average rate, so timecode can disagree with an NLE. | Detect VFR in the probe (packet timing spread) and warn on import; plan conform or proxy in phase 2. |
| 9 | MP4 edit lists (audio offset from video) | The decoded audio may start at a different time from the first video frame. | Read the edit-list offset in the probe and shift; test with a fixture that has one. |
| 10 | Several audio tracks | Detection and playback use the first audio stream; the others are ignored without a word. | Show "Track 1 of 3" and let the user pick in phase 2; for now, say which track is used. |
| 11 | A video codec the browser can't play (HEVC on Firefox, ProRes, AVI) | Detection works (ffmpeg decodes it), the stage shows the playback error. | Phase 2 proxies; until then the message names the codec and says detection and export still work. |
| 12 | Disk fills up during upload or decode | The upload fails with "write-failed"; decoding fails as "unreadable", which blames the file. | A separate "storage-full" message; clean up the partial folder (already done for uploads). |

## Handled (keep the tests)

| Case | How |
|---|---|
| Not media, no audio, unreadable, too large, empty upload | Short messages from `errorMessages.ts`, folder removed; e2e covered. |
| File deleted while it's being streamed | Opened before answering; a late delete can't cut the stream; 404 if already gone. |
| Requests the browser abandons | The stream ends on abort and closes its file. |
| Silence at the very start or end | Clips and cuts are computed from the edges; tested. |
| Pre head and post tail larger than a silence | The region drops out (`hasLength`); tested. |
| Trims that would overlap or invert | Clamped to neighbours and at least one frame; tested. |
| Undo after a cut, sliders after a cut | Snapshots hold the cut; sliders start over and the panel says Undo brings the cut back. |
| Play at the end, Play in removed material | Starts again at the first clip, or the next one; one press. |
| Storage blocked (private windows) | Settings fall back to defaults; nothing throws. |
| Settings changed in another tab | The `storage` event syncs them. |
| Short windows and phones | The app fits the window at every size; tested at four sizes. |
| Reduced motion | The drawer doesn't animate. |
| Requests from other origins or hosts | `withLocalGuard` rejects them. |

## Code rule findings

Three derived types the rules ban slipped in before the rule existed; each gets a named type:
- `lib/media/parseProbeOutput.ts`: `MediaInfo["audio"]`.
- `components/detection/DetectionPanel.tsx`: `keyof DetectionValues`.
- `components/player/useCurrentTime.ts`: `keyof HTMLMediaElementEventMap`.
