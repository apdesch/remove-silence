# Code map

Every source file in one line: what it's for and where it fits. The code has almost no comments by design: names say
what a function does, and this map says why it exists. A unit test fails if a file is missing from this list.
For diagrams see `SYSTEM_DESIGN.md`; for the timeline in depth, `TIMELINE.md`.

## The main flows

- **Upload:** `DropZone` → `useMediaUpload` → `uploadMedia` → `POST /api/media` → `storeUpload` (save, probe, decode
  audio-only to WAV, record) → the workspace opens.
- **Analysis:** `useAnalysis` starts the worker, which streams PCM from `/api/media/:id/pcm` (`streamAudio`) and
  builds loudness levels and waveform peaks chunk by chunk (`createAudioLoader`) → `useDetectionRuns` asks for detection whenever settings change → regions.
- **Editing:** timeline actions → `useEditorHistory` (`timelineReducer` + undo snapshots) → the timeline redraws.
- **Playback:** `<video>` is the clock → `useCurrentTime` → timecode display, playhead and waveform scrubber.
- **Playback copy:** `useMediaPlayback` asks whether the browser can play the file → `usePlaybackCopy` →
  `POST …/playback-copy` → the job queue runs `makePlaybackCopy` → the copy swaps in.
- **Reverse and scrub:** J or a drag → `useReversePlayback` / `useScrubAudio` → `createTape` (the AudioWorklet reading
  `scrub.pcm`) → the tape clock drives the displays.
- **Export:** `ExportMenu` → media: `useMediaExport` → `POST …/exports` → `planExport` and ffmpeg; editors:
  `toNleTimeline` → a writer in `lib/export/nle/` → a download in the page.

## `app/` — Next.js pages and API routes

- `app/layout.tsx` — The page shell: fonts, theme CSS and the script that applies the saved theme before first paint.
- `app/page.tsx` — The one page: renders the app shell.
- `app/api/health/route.ts` — Reports whether ffmpeg and ffprobe are installed.
- `app/api/lan/route.ts` — LAN mode's sign-in link: keeps the checked token in a strict cookie, then opens the app.
- `app/api/media/route.ts` — Accepts an upload and stores it (via `storeUpload`).
- `app/api/media/[id]/route.ts` — Streams the original file with byte ranges, or deletes the upload (canceling its copy).
- `app/api/media/[id]/video-index/route.ts` — Serves the video's packet index for WebCodecs, building it on first use.
- `app/api/media/[id]/keyframe-gap/route.ts` — Answers the longest stretch of video between keyframes, read once and kept.
- `app/api/media/[id]/poster/route.ts` — Serves the video's first frame as a JPEG, making it on first use.
- `app/api/media/[id]/playback-copy/route.ts` — Starts, streams (by byte range) or cancels the upload's playback copy.
- `app/api/media/[id]/playback-copy/status/route.ts` — The playback copy's state and progress, for the loading bar to poll.
- `app/api/media/[id]/exports/route.ts` — Queues a media export of the kept ranges and answers its id.
- `app/api/media/[id]/exports/[exportId]/route.ts` — Downloads a finished export under its name ("interview-cut.mp4"), or cancels it.
- `app/api/media/[id]/exports/[exportId]/progress/route.ts` — Streams an export's state and progress; a dropped connection cancels it.
- `app/api/media/[id]/scrub/route.ts` — Prepares the tape's 48 kHz samples, and streams them by byte range.
- `app/api/media/[id]/scrub/status/route.ts` — The scrub audio's state and progress, for the loading bar to poll.
- `app/api/media/[id]/pcm/route.ts` — Streams decoded audio samples for analysis (mono, or stereo on request).
- `app/api/media/[id]/audio/route.ts` — Streams the decoded WAV that audio-only files play from.
- `instrumentation.ts` — Runs the startup tasks once when the server starts.

## `components/` — the interface

**Shell**
- `components/shell/FfmpegNotice.tsx` — The full-page notice when the server has no ffmpeg, with `pnpm setup:system`.
- `components/shell/useFfmpegMissing.ts` — Asks `/api/health` once on load whether ffmpeg is missing.
- `components/shell/AppShell.tsx` — Top level: the empty screen with the drop zone, or the open file's workspace; a file dropped anywhere opens.
- `components/dev/TouchDebug.tsx` — With `pnpm dev:lan --touch-debug`: a circle under each finger, the timeline's zoom, the last touch events and each video's media events.
- `components/dev/useTouchLog.ts` — Tracks every finger on the screen and logs pointer and touch events for `TouchDebug`.
- `components/dev/useMediaLog.ts` — Logs every video's loading events, ready state and loaded ranges for `TouchDebug`.
- `components/shell/EmptyWorkspace.tsx` — The screen before a file is ready: the header, the page heading and one fixed-size panel for the drop zone and the loading steps.
- `components/shell/AppHeader.tsx` — The header: file name and actions, undo/redo, theme toggle, settings, export; only the theme and settings before a file is open.
- `components/shell/WorkspaceLayout.tsx` — Lays out video, detection and timeline: Detection a column on large screens, a drawer below.
- `components/shell/useDetectionDrawer.ts` — Whether Detection is open: CSS decides until the user toggles it.
- `components/shell/useFileDrop.ts` — Takes a file dropped anywhere in the window, with the drag highlight; off while uploading.
- `components/shell/TimelineResizeGrip.tsx` — The grip in the gap above the timeline: drag, arrow keys, Home or double-click to reset.
- `components/shell/useTimelineResize.ts` — Drags and keys for the grip; previews on the page, saves the height once a drag ends.
- `components/shell/useTimelineHeight.ts` — The timeline's dragged height as a share of the workspace, remembered; none means the default layout.
- `components/shell/useTimelineShare.ts` — How much of the workspace the timeline takes, for the grip's screen-reader value.
- `components/shell/toTimelineRows.ts` — The workspace's grid rows for a timeline size, keeping room for the viewer and the Threshold field.
- `components/shell/useStageLimit.ts` — Measures how tall the stage must stay, for the grid's limit: for Detection beside it to show through its Threshold note, or elsewhere for the picture to keep 120 px with the transport whole.
- `components/shell/SectionBoundary.tsx` — Catches a crash in one section and offers Try again, so the rest keeps working.
- `components/shell/useScreenSize.ts` — Says whether the screen is a phone, tablet or desktop, matching the CSS breakpoints.
- `components/shell/AppearanceToggle.tsx` — The header's light/dark switch.
- `components/shell/MoreMenu.tsx` — Phones only: Redo and the light/dark switch that don't fit in the header.

**Editor**
- `components/editor/MediaWorkspace.tsx` — Everything for one open file: analysis, editing history, playback, layout.
- `components/editor/MediaLoader.tsx` — One loading notice from the upload through the playback copy and the audio, then the workspace.
- `components/editor/describeLoading.ts` — What the loading notice says at each step: title, number, progress and note.
- `components/editor/useEditorHistory.ts` — The edit document and settings with undo/redo; one step per edit or gesture.
- `components/editor/useDetectionRuns.ts` — Runs detection when settings change and records each result.
- `components/editor/useDiscardGuard.ts` — Asks before closing or replacing a file with edits; the dialog's text and actions.
- `components/editor/useSequencePlayback.ts` — The timeline's sequence (the whole file) and what playback plays: skips, loop.
- `components/editor/ConfirmDiscardDialog.tsx` — Asks before closing or replacing a file that has edits.

**Media and analysis**
- `components/media/DropZone.tsx` — The empty state: drop or choose a file, with errors.
- `components/media/checkLocalPlayback.ts` — Before uploading, whether this browser can play the picked video, from its header.
- `components/media/useMediaUpload.ts` — Upload state (idle, uploading, ready, failed, and whether a playback copy will follow); only the newest upload counts, and replacing, closing or canceling stops and cleans up.
- `components/media/NoAudioDialog.tsx` — The dialog for a video with no sound: the slow-motion hint, Close and Choose
  another file.
- `components/media/FileActions.tsx` — The open-another-file and close-file buttons beside the file name.
- `components/analysis/useAnalysis.ts` — Starts the analysis worker, which reads the PCM, and answers detection requests.

**Export**
- `components/export/ExportMenu.tsx` — The header's Export button: the menu (formats with hints, editors by name), Ctrl+E, and a split button that repeats the last export; a phone gets the sheet.
- `components/export/ExportButton.tsx` — The green Export button that opens the Export menu or sheet.
- `components/export/ExportSheet.tsx` — Export on a phone: a bottom sheet with the formats, and the editors on an inner page.
- `components/export/ExportSheetFormats.tsx` — The Export sheet's first page: video and audio formats with hints, and Export to editor.
- `components/export/ExportSheetEditors.tsx` — The Export sheet's inner page: the editors, with the frame rate for an audio file.
- `components/export/exportOptions.ts` — The export menu's formats and editors, with their hints and split-button labels.
- `components/export/useMediaExport.ts` — Starts an export of the kept ranges, follows its progress stream, downloads it, cancels (also when the file closes).
- `components/export/EditorFrameRateMenu.tsx` — For audio files, the editor timeline's frame rate, as a submenu of the Export menu.
- `components/export/useLastExport.ts` — The last export chosen, remembered per browser, for the split button.
- `components/export/useEditorFrameRate.ts` — The chosen editor frame rate for audio files, remembered per browser.
- `components/export/ExportProgress.tsx` — "Exporting MP4… 42%" with Cancel, or the failure with Try again, in the Export button's place.

**Player**
- `components/player/VideoStage.tsx` — The video (or audio-only waveform), its playback errors, and the transport.
- `components/player/usePlayability.ts` — Whether this browser can show the video: checked from the probe, overruled by the element.
- `components/player/canBrowserPlay.ts` — Asks MediaCapabilities (or canPlayType) about the upload's exact codec.
- `components/player/usePlaybackCopy.ts` — Starts the playback copy, at once or in the background lane, and polls its progress.
- `components/player/useDistantKeyframes.ts` — Asks the server once whether the video's keyframes are far enough apart to need a copy.
- `components/player/usePreparedAudio.ts` — Prepares the scrub audio as the last loading step, and follows its progress.
- `components/player/followJob.ts` — Starts a server job and polls its status until it ends.
- `components/player/useCopySource.ts` — Swaps the finished copy into the video element, keeping the time and play state.
- `components/player/usePosterUntilSeek.ts` — The video's first frame as its placeholder, until the first seek.
- `components/player/useLoadOnFirstGesture.ts` — Starts loading a video on the page's first tap or key (iPhone Safari waits).
- `components/player/seekRequestEvent.ts` — The event a seek sends with its time, so the playhead moves before the video loads.
- `components/player/PlaybackCopyMessage.tsx` — In the viewer, after a copy failed: Try again, then the new copy's progress and Cancel.
- `components/player/Transport.tsx` — Play, Loop, Skip silences, the stepper, speed and volume: one row from tablet up.
- `components/player/SilenceStepper.tsx` — `‹ 2/3 ›` at a fixed width: jumps to the previous or next silence's start.
- `components/player/SpeedMenu.tsx` — The `1×` button and its Playback speed menu, 0.5× to 2×, remembered.
- `components/player/usePlaybackSpeed.ts` — Keeps the media on the chosen speed, and puts it back there when shuttling pauses.
- `components/player/usePlaybackVolume.ts` — Puts the remembered volume and the mute on the media element; playback only.
- `components/player/useMediaPlayback.ts` — Whether the browser plays the file, the playback copy it needs (first, or in the background for distant keyframes), and the loading step.
- `components/player/useLatch.ts` — True from the first render a value is true, and true after that.
- `components/player/MediaPlaybackContext.ts` — The open file's playability and copy, shared from the loader to the viewer.
- `components/player/useCanSetVolume.ts` — False on iPhone, whose Safari ignores a media element's volume.
- `components/player/VolumeControl.tsx` — A speaker button opening a vertical volume slider, its level and the mute.
- `components/player/MuteToggle.tsx` — The one mute toggle: in the volume popover, on phones, and where volume is fixed.
- `components/player/MuteContext.ts` — Hands the open file's mute to the volume popover; not remembered.
- `components/player/TimecodeDisplay.tsx` — The current and total timecode in sequence time; re-renders while playing.
- `components/player/tape/useReversePlayback.ts` — J hands playback to the tape; stopping hands it back at that frame.
- `components/player/tape/useReverseVideo.ts` — The reverse picture: WebCodecs when this browser can decode the file, else stepping.
- `components/player/tape/useDecodedVideo.ts` — Draws decoded pictures backward on the canvas as the tape clock moves.
- `components/player/tape/fetchReverseIndex.ts` — The video index, or null when WebCodecs can't take this file.
- `components/player/tape/decodeRun.ts` — Fetches a run's packets and decodes them forward into stage-sized pictures.
- `components/player/tape/createRunCache.ts` — Holds the run on screen and the one before, closing other runs' pictures.
- `components/player/tape/drawPicture.ts` — Sizes the canvas to the stage and draws a picture centered.
- `components/player/tape/measureStage.ts` — The stage's size in device pixels.
- `components/player/tape/useReverseJumps.ts` — While J plays, skips or mutes removed material, as forward playback does.
- `components/player/tape/withTapeStops.ts` — Seeks and frame steps stop the tape first.
- `components/player/tape/useIsTapeRunning.ts` — Whether the tape (J) is playing.
- `components/player/tape/useSteppedVideo.ts` — Steps the picture with the tape by seeking to its frame, skipping when behind.
- `components/player/tape/useTape.ts` — One tape per file and use (reversing, scrubbing), closed on unmount.
- `components/player/tape/useScrubAudio.ts` — Drag scrubbing's audio: stops playback, then a tape of its own chases the pointer.
- `components/player/tape/useStepSound.ts` — A frame step's sound on the scrub's tape, dropped if it would come late.
- `components/player/tape/useScrubDrag.ts` — A press seeks; a drag past 3 px is handed to the scrub.
- `components/player/tape/ScrubAudioContext.ts` — Hands the open file's scrub audio to every draggable playhead.
- `components/player/tape/createScrubber.ts` — Moves the playhead with the pointer and sends the pointer to the chasing tape.
- `components/player/tape/createTape.ts` — One file's tape: play, stop and close, wired from the parts below.
- `components/player/tape/createTapeConnection.ts` — Opens the audio graph on first use, resumes it each play, and sets its volume.
- `components/player/tape/openTapeNode.ts` — Creates the tape's AudioWorkletNode and its volume gain on the shared context once its worklet has loaded.
- `components/player/tape/readAudioContext.ts` — The page's one audio context, with the tape worklet loaded into it once.
- `components/player/tape/useAudioUnlock.ts` — Unlocks the shared audio context on the first tap, click or key (iOS needs a finished tap).
- `components/player/tape/createPlayState.ts` — Whether the tape plays, and who hears where it stopped.
- `components/player/tape/createChunkLoader.ts` — Keeps the worklet holding the scrub audio around the tape.
- `components/player/tape/createChunkFetcher.ts` — Fetches chunks into the worklet, pending until held, and learns the file's length.
- `components/player/tape/fetchScrubChunk.ts` — One byte-range request for a chunk of scrub audio, decoded.
- `components/player/useSampleWindow.ts` — The scrub audio's samples behind a zoomed-in view, fetched in 2 s chunks plus one each side, joined in the same render once in.
- `components/player/ReverseCanvas.tsx` — The canvas over the video that shows WebCodecs pictures while reversing.
- `components/player/usePlayback.ts` — Playing state plus play/pause, frame step and seek commands for the media element.
- `components/player/usePlaybackJumps.ts` — Plays only the kept clips, jumping over removed parts.
- `components/player/standby/useTwoPlayers.ts` — The video on screen and the one standing by for the next skip, and the swap.
- `components/player/standby/useStandby.ts` — Checks each frame of playback for a skip the standby player can take over.
- `components/player/standby/createStandby.ts` — The standby player's steps: wait before the next clip, roll muted, take over.
- `components/player/standby/takeOver.ts` — Hands sound and picture from one player to the other in the same frame.
- `components/player/useAnimationLoop.ts` — Calls a function on every animation frame while active, flagging the first.
- `components/player/useCurrentTime.ts` — The time to show: the tape clock while J plays, else the media clock each frame.
- `components/player/tape/TapeClockContext.ts` — Hands the open file's tape clock to every time display.
- `components/player/tape/createTapeClock.ts` — Where the tape is heard, as an external store that changes once per frame.
- `components/player/tape/createListeners.ts` — The subscribe half of an external store.
- `components/player/tape/createFrameLoop.ts` — Calls a function every animation frame for as long as it returns true.
- `components/player/AudioWaveform.tsx` — Audio-only stage: the themed waveform with loading and fallback states.
- `components/player/WaveformCanvas.tsx` — Draws a waveform shape, one column per device pixel, in the canvas's text color.
- `components/player/PlayheadMarker.tsx` — The playhead's downward triangle, shared by the stage and timeline.
- `components/player/WaveformScrubber.tsx` — Makes the stage waveform a seek bar: click or drag.

**Detection**
- `components/detection/DetectionPanel.tsx` — The four sliders, Fade audio at cuts and the result line.
- `components/detection/FadeAudioToggle.tsx` — The Fade audio at cuts checkbox, saved with the playback settings.
- `components/detection/PresetPicker.tsx` — Save and recall detection settings: the preset select, Save as and Delete.
- `components/detection/PresetNameField.tsx` — Naming a new preset: Enter saves, Esc cancels.
- `components/detection/useDetectionPresets.ts` — Saved detection presets in localStorage, shared with other tabs.
- `components/detection/DetectionToggle.tsx` — The header button that shows or hides Detection at every size.

**Timeline** (in depth: `TIMELINE.md`)
- `components/timeline/Timeline.tsx` — Loading and error states; mounts the track once the audio is ready.
- `components/timeline/TimelineTrack.tsx` — Wires the timeline together: toolbar, canvas, overlays, ruler and playheads.
- `components/timeline/TimelineHeading.tsx` — The `Timeline` heading with its channel and audio track badges; phones show one badge.
- `components/timeline/TimelineToolbar.tsx` — The one row above the track: heading and selection left, tools right.
- `components/timeline/describeSelection.ts` — Names what's selected and what Delete would remove, or null.
- `components/timeline/DeleteButton.tsx` — The first tool: always there, disabled with nothing selected.
- `components/timeline/EditControls.tsx` — One button that follows the playhead: Split region on a silence, Add silent region over sound.
- `components/timeline/usePlayheadEdits.ts` — Split region, Add silent region and B at the frame on screen; a split selects the half after it.
- `components/timeline/SnappingToggle.tsx` — The magnet toggle.
- `components/timeline/ZoomControls.tsx` — Zoom out, zoom in and zoom to fit; hidden on touch phones, where pinch zooms.
- `components/timeline/TrackLabel.tsx` — The audio track badge's words, shorter on smaller screens.
- `components/timeline/TrackOverlays.tsx` — The focusable layer: silences and the sounds between them.
- `components/timeline/TimelineCanvas.tsx` — Places the canvas in the scrolled track over the view it draws and runs the painters on every change.
- `components/timeline/RulerCanvas.tsx` — The ruler's own small canvas, repainted every frame of a resize or zoom.
- `components/timeline/LaneLabels.tsx` — L and R at the top of each stereo lane, as text.
- `components/timeline/painting/createPainter.ts` — What every painter needs: context, pixel ratio, size and theme colors.
- `components/timeline/painting/paintRuler.ts` — The ruler: baseline, ticks at exact frames, timecode labels.
- `components/timeline/painting/toCanvasFont.ts` — A canvas font in device pixels, without var(), which canvas rejects.
- `components/timeline/painting/paintWaveform.ts` — One lane per channel shown, each clip's visible slice painted in place.
- `components/timeline/painting/paintSlice.ts` — The waveform shape for one slice of one lane, one column per device pixel; paler inside silences.
- `components/timeline/painting/rulerHeight.ts` — The ruler band's height (32 px); overlays start below it.
- `components/timeline/RegionOverlay.tsx` — One silence: a focusable button, with trim handles when selected.
- `components/timeline/TrimHandle.tsx` — A draggable, keyboard-steppable grip on a region's edge.
- `components/timeline/SoundOverlay.tsx` — The sound between silences, selectable so it can be marked silent.
- `components/timeline/SoundHandles.tsx` — The selected sound's two trim handles, which move the silences beside it.
- `components/timeline/SelectionLabel.tsx` — What's selected, its name and range, after the heading.
- `components/timeline/TimelinePlayhead.tsx` — The playhead line; follows the clock.
- `components/timeline/useClearOnOutsidePress.ts` — Clears the selection on a press outside it, a gap included; scrubbing keeps it.
- `components/timeline/useFollowPlayhead.ts` — Scrolls the zoomed timeline to keep the playing playhead in view.
- `components/timeline/HoverPlayhead.tsx` — The optional line that follows the mouse with its timecode; visual only.
- `components/timeline/useTimelineSelection.ts` — What's selected on the track; a press outside clears it.
- `components/timeline/useSelectionActions.ts` — Keep, Delete and the timeline's own keys for the selection.
- `components/timeline/useRegionTrimDraft.ts` — Trimming a silence or a sound, or drawing one: a clamped draft while dragging, one undo step on release.
- `components/timeline/useDrawRegion.ts` — Drag on a sound to draw a silence: 3 px with a mouse, a 400 ms hold on touch; Esc cancels.
- `components/timeline/useRulerScrub.ts` — Clicking or dragging the ruler to move the playhead, with snapping.
- `components/timeline/useSnapping.ts` — Snaps a frame to targets within 8 px unless snapping is off or ⇧ is held.
- `components/timeline/readContentWidth.ts` — The track's own width, leaving out a trim handle that bleeds past its edge.
- `components/timeline/useTrackTabbing.ts` — Tab and ⇧Tab walk every silence and sound in time order, drawn or not.
- `components/timeline/useTimelineZoom.ts` — Zoom and scroll for the timeline, and the frames in view; wires the hooks below.
- `components/timeline/usePlayheadZoom.ts` — The buttons' and keys' zoom: anchored on the playhead in view, else the middle.
- `components/timeline/useZoomLevel.ts` — The zoom level; keeps the anchor point still once the wider content is laid out.
- `components/timeline/useScrollTracking.ts` — Follows scrolling and resizing, so the canvas knows what's in view.
- `components/timeline/useWheelZoom.ts` — Ctrl+wheel and trackpad pinch zoom around the pointer.
- `components/timeline/usePinchZoom.ts` — Two-finger touch pinch.

**Volume meter**
- `components/meter/VolumeMeter.tsx` — The file's own level at the playhead, L and R bars on a canvas; slimmer on phones.
- `components/meter/useMeterLoop.ts` — Runs the meter's engine for its canvas and media element; sizes the canvas.
- `components/meter/createMeterEngine.ts` — Reads the peaks under the playhead each animation frame while it moves.
- `components/meter/paintMeter.ts` — Draws the scale, zones, peak hold, peak numbers, clip lights and threshold line, in two sizes.

**Shortcuts**
- `components/shortcuts/useShortcuts.ts` — One window key listener: key press → combo → action from the shortcut table.
- `components/shortcuts/ShortcutEditor.tsx` — The shortcut editor dialog: search, Reset all, the list, Done.
- `components/shortcuts/ShortcutSections.tsx` — The editor's list by area, with the recording row and any choice it needs.
- `components/shortcuts/ShortcutRow.tsx` — One action: its keys to click and record, "+", "Not set", reset.
- `components/shortcuts/BindingButton.tsx` — One key cell; shows "Press keys…" while recording.
- `components/shortcuts/useRecording.ts` — Records a key for a slot: saves a free one, holds the rest for a choice.
- `components/shortcuts/ComboKeys.tsx` — A combo shown as key caps with this platform's key names.
- `components/shortcuts/OpenShortcutsContext.ts` — Opens the shortcut editor from the Settings menu.
- `components/shortcuts/useShortcutEditor.ts` — Whether the shortcut editor is open; ? opens it from anywhere.
- `components/shortcuts/useKeymap.ts` — The editor's view of the saved shortcuts, with saving, in step with other tabs.
- `components/shortcuts/storedShortcuts.ts` — The saved shortcut changes, read by the shortcut editor and the key handler.
- `components/shortcuts/readKeymap.ts` — The keymap in use: saved changes over the defaults, invalid ones dropped.
- `components/shortcuts/isFocusKey.ts` — Space or Enter on a button, or Tab, outside a popup: a bound shortcut takes it.
- `components/shortcuts/isTypingTarget.ts` — Keys that belong to what has focus: typing in a field, a slider, a button.
- `components/editor/useWorkspacePlayback.ts` — The workspace's sound and shuttle: speed, mute, volume, reverse and scrub audio.
- `components/editor/useWorkspaceShortcuts.ts` — Playback and edit keys: play, steps, silences, skip, undo, open.
- `components/editor/createShuttle.ts` — J, K, L, Shift+J, Shift+L and Space: reverse on the tape, forward on the element, speeds and stop.
- `components/timeline/useTimelineShortcuts.ts` — Timeline keys: keep, delete, split, nudge edges (Alt for ten frames), zoom.

**Settings and theme**
- `components/settings/SettingsMenu.tsx` — The gear menu: appearance, theme, playback and shortcuts; a phone gets the sheet.
- `components/settings/AppearanceSegments.tsx` — System, light or dark, as a segmented control.
- `components/settings/PlaybackOptions.tsx` — The menu's Playback group: follow while playing, hover playhead, volume meter.
- `components/settings/usePlaybackSettings.ts` — Reads and saves the playback settings shared by the menu and timeline.
- `components/settings/TapePitchLabel.tsx` — The Tape-style pitch label and its one-line explanation, shared by the menu and the sheet.
- `components/settings/ThemeOptions.tsx` — The Settings menu's Theme row, opening the theme list with color swatches as a submenu.
- `components/settings/SettingsSheet.tsx` — Settings on a phone: a bottom sheet with a main page and a Theme page.
- `components/settings/SheetMainPage.tsx` — The sheet's first page: appearance, the Theme row, playback and shortcuts.
- `components/settings/SheetAppearance.tsx` — System, Light or Dark as a segmented control in the sheet.
- `components/settings/SheetPlayback.tsx` — The sheet's follow-while-playing choices and playback toggles.
- `components/settings/SheetThemeList.tsx` — Every theme with its swatches, as radio rows in the sheet.
- `components/settings/ThemeSwatches.tsx` — A theme's two backgrounds and accent as three small dots.
- `components/settings/GearButton.tsx` — The header's gear button that opens Settings.
- `components/settings/appearanceOptions.ts` — System, Light and Dark with their icons.
- `components/theme/useTheme.ts` — Reads the theme from `<html>` and changes it; the DOM is the single source.

**Storage** (`components/storage`)
- `components/storage/createStoredText.ts` — One saved value in localStorage: read, write and subscribe, synced across tabs, kept in memory when storage is blocked.
- `components/storage/useStoredText.ts` — Reads a stored value and re-renders when it changes, here or in another tab.

**UI building blocks**
- `components/ui/IconButton.tsx` — An icon button with a label and tooltip, in the default or small (in a group) size.
- `components/ui/ButtonTooltip.tsx` — The tooltip on hover or Tab, not when a closing menu hands focus back.
- `components/ui/InlineAlert.tsx` — A choice asked in place: a message with confirm and Cancel, or Cancel alone.
- `components/ui/SliderField.tsx` — A slider with a number box: typing, arrow-key steps, clamping.
- `components/ui/ProgressBar.tsx` — A labeled progress bar that never shows a broken percentage.
- `components/ui/NoticePanel.tsx` — The dashed panel around a notice, in the upload's place and look.
- `components/ui/ProgressNotice.tsx` — Every loading step's notice: its number, one bar across all the steps, and Cancel.
- `components/ui/DropdownMenuContent.tsx` — The styled panel of a dropdown menu.
- `components/ui/DropdownMenuCheckboxItem.tsx` — A checkbox choice inside a dropdown menu.
- `components/ui/DropdownMenuLabel.tsx` — A heading inside a dropdown menu.
- `components/ui/DropdownMenuRadioItem.tsx` — A radio choice inside a dropdown menu.
- `components/ui/DropdownMenuSeparator.tsx` — A divider inside a dropdown menu.
- `components/ui/keepMenuOpen.ts` — Stops a menu closing when an item is picked, so themes can be compared.
- `components/ui/getPointerFraction.ts` — Where the pointer is across an element, from 0 to 1.
- `components/ui/BottomSheet.tsx` — A phone's sheet from the bottom of the screen, closed by ✕, Esc, a tap outside or a drag down.
- `components/ui/useSheetDrag.ts` — Dragging a sheet's grab bar: it follows the finger, then springs back or slides away and closes.
- `components/ui/SheetHeader.tsx` — A sheet's top row: its title, or `‹ Title` on an inner page, and ✕.
- `components/ui/SheetHeading.tsx` — A section heading in a sheet that names the rows under it.
- `components/ui/SheetRow.tsx` — One 44 px radio or checkbox row in a sheet, with a check when on.
- `components/ui/SheetButton.tsx` — One 44 px row in a sheet that runs something or opens an inner page.

## `lib/` — logic, mostly pure

**Detection** (`lib/detect`)
- `lib/detect/detectSilence.ts` — Levels in, frame-accurate silent ranges out: fills in silence where the video outlasts its audio, then runs `findSilentRuns` and `toFrameRegions`.
- `lib/detect/computeWindowLevels.ts` — Loudness of each 10 ms window in dBFS, from a whole buffer.
- `lib/detect/createLevelBuilder.ts` — The same levels from samples that arrive in chunks.
- `lib/detect/filterBelowSpeech.ts` — An 80 Hz high-pass filter on the analysis mix before its levels are measured, so rumble and hum below speech don't count as sound.
- `lib/detect/createSpeechFilter.ts` — That filter, keeping its memory from one chunk to the next.
- `lib/detect/findSilentRuns.ts` — Runs of quiet windows at least the minimum length.
- `lib/detect/toFrameRegions.ts` — Seconds to whole frames, snapped inward, with pre head and post tail applied.
- `lib/detect/buildDetectionSettings.ts` — Turns the sliders' frame values into detection settings at the file's rate.
- `lib/detect/defaultDetectionValues.ts` — The sliders' starting values.
- `lib/detect/detectionFields.ts` — The four detection sliders: ranges and wording, shared by the panel and presets.
- `lib/presets/parseDetectionPresets.ts` — Saved presets read back: broken entries dropped, values clamped, at most 20.
- `lib/presets/savePreset.ts` — Replaces a preset with the same name, or adds one.
- `lib/presets/findMatchingPreset.ts` — The preset the sliders are on, if any.
- `lib/presets/decideSaveName.ts` — What saving under a name does: save, ask to replace, full, or refuse.
- `lib/presets/presetLimits.ts` — At most 20 presets, names up to 40 characters.
- `lib/detect/describeDetectionResult.ts` — The result sentence ("3 silences found", or the empty-state messages).
- `lib/detect/defaultWindowSeconds.ts` — The loudness window length (10 ms).

**Analysis worker** (`lib/analysis`, `workers/`)
- `workers/analysis.worker.ts` — The Web Worker that runs analysis off the main thread.
- `workers/tape.worklet.ts` — The tape's AudioWorklet: a thin shell that renders each block from `lib/tape`, with state per processor.
- `lib/analysis/analysisSampleRate.ts` — The rate detection, the waveform and the meter hear the file at, 16 kHz.
- `lib/analysis/handleAnalysisRequest.ts` — The worker's logic as a pure function: take the audio's chunks, answer detect requests.
- `lib/analysis/streamAudio.ts` — Reads the analysis PCM a chunk at a time, each handled before the next is read.
- `lib/analysis/createAudioLoader.ts` — Folds each chunk into the levels and peaks, keeping only those.
- `lib/analysis/createSampleReader.ts` — Network chunks to whole samples and stereo pairs, holding back a split one.
- `lib/analysis/createFloatList.ts` — A Float32Array that grows by doubling.
- `lib/analysis/initialAnalysisState.ts` — The worker's empty starting state.
- `lib/analysis/splitStereo.ts` — Interleaved stereo into left, right and their mix.

**Timeline and history** (`lib/timeline`, `lib/history`)
- `lib/timeline/buildExportSequence.ts` — What exports use: the kept ranges back to back, every region cut out.
- `lib/timeline/buildSequence.ts` — A sequence: the whole file, or kept ranges back to back (what exports use).
- `lib/timeline/sequenceToSource.ts` — The file frame shown at a sequence frame.
- `lib/timeline/sourceToSequence.ts` — Where a file frame sits in the sequence; removed material maps to where playback resumes.
- `lib/timeline/findEdges.ts` — Where ↑ and ↓ stop: every sound and silence edge.
- `lib/timeline/findSnapEdges.ts` — What the playhead snaps to: silence edges.
- `lib/timeline/visibleSlice.ts` — The part of a clip inside the view, and the file frame it starts at.
- `lib/timeline/listTrackItems.ts` — Everything selectable on the track, in time order: sounds and silences.
- `lib/timeline/getOverlayWindow.ts` — The frames whose buttons are drawn: the view plus one view's width each side.
- `lib/timeline/findPlaybackJump.ts` — While playing kept ranges: stay, jump to the next range, or stop at the end.
- `lib/skip/findNextCut.ts` — The skip ahead: when this clip ends and the next starts, from exact frames.
- `lib/skip/judgeHandover.ts` — Whether the standby player takes over now, waits, or has drifted too far.
- `lib/skip/steerSpeed.ts` — The muted standby player's speed, so it meets the cut on time.
- `lib/skip/estimateStartup.ts` — How long a player takes to start, averaged over skips.
- `lib/timeline/findReverseAction.ts` — What reverse playback does at a frame: stay, jump back, stop, or mute.
- `lib/timeline/findReverseJump.ts` — The same rule played backward: stay, jump to the previous range's end, or the start.
- `lib/timeline/findPlayStart.ts` — Where Play starts with Skip silences on: here, the next kept range, or the first from the end.
- `lib/timeline/findPlayedRanges.ts` — What playback plays: all but the silences with Skip silences on.
- `lib/timeline/findSilenceStep.ts` — The stepper's number and where its arrows go.
- `lib/timeline/describeRemoval.ts` — The stats line: "Removes 0:12 of 1:40 (12%) · 9 cuts".
- `lib/timeline/createTimelineDocument.ts` — The edit document: the regions, and the ranges you added or marked silent.
- `lib/timeline/timelineReducer.ts` — Every edit as a pure action; dispatches to the edits below.
- `lib/timeline/edits/createRegion.ts` — A detected silence as a region marked for removal.
- `lib/timeline/edits/createUniqueRegion.ts` — A new region with an id no other region holds (a trimmed one keeps its old id).
- `lib/timeline/edits/replaceRegions.ts` — New detection results as fresh regions, joined with the regions you added or marked silent.
- `lib/timeline/edits/editRegion.ts` — Delete or trim one silence, joining a neighbor its edge reaches; the ranges you added follow it.
- `lib/timeline/edits/moveSoundEdge.ts` — A sound's edge moved: reshapes the silence beside it, or creates one at the file's edge.
- `lib/timeline/edits/trimSound.ts` — Commits a sound's trim: drops emptied silences, joins what an emptied sound leaves touching.
- `lib/timeline/edits/markSilent.ts` — Mark as silent: an exact sound between silences becomes a region, joined with the silences it touches.
- `lib/timeline/edits/drawRegion.ts` — A silence drawn on a sound: rounded, kept off other silences, joined to those it touches.
- `lib/timeline/edits/joinSilence.ts` — A range of sound made silent, joined to the silences it touches; the left one keeps its id.
- `lib/timeline/edits/addRegion.ts` — Add silent region: half a second from a frame, joined to any region it reaches.
- `lib/timeline/edits/bladeAtFrame.ts` — B: splits on a silence, adds a silent region over sound.
- `lib/timeline/edits/mergeRanges.ts` — Joins ranges that overlap or touch, in order.
- `lib/timeline/edits/splitAtFrame.ts` — Split region: splits the silence at a frame in two, or joins the halves at a split.
- `lib/timeline/trimRegion.ts` — Moves one edge, clamped to its neighbors and the file; never overlaps.
- `lib/timeline/findSounds.ts` — The sound between silences: every stretch no region covers.
- `lib/timeline/findSoundTrimSelection.ts` — What stays selected after a sound's trim: the sound at its new size, or the silence it joined.
- `lib/timeline/computeKeptRanges.ts` — What remains after removing every region marked remove.
- `lib/timeline/findExportBlock.ts` — Why Export is disabled: no silence to remove, or nothing would be left.
- `lib/timeline/getTimelineView.ts` — The first and last frame in view, from scroll and zoom.
- `lib/timeline/widenView.ts` — The view plus an eighth of it each side: what the waveform's canvas draws.
- `lib/timeline/getZoomedScroll.ts` — The scroll position that keeps the pointer's spot still when zooming.
- `lib/timeline/getMaxZoom.ts` — How far the timeline can zoom: 24 px per frame, or less on a long file so its width stays under 16 million px.
- `lib/timeline/getFollowScroll.ts` — Where to scroll so the playhead stays in view: Scroll at ¾, Fixed, Off.
- `lib/timeline/snapFrame.ts` — The nearest target within the tolerance, else the frame itself.
- `lib/timeline/getRulerTicks.ts` — Ruler ticks on exact frames, spaced so labels never overlap.
- `lib/timeline/chooseRulerStep.ts` — The ruler's labeled step: 96 px apart at least, and a denser one only at 192 px.
- `lib/history/createHistory.ts` — An empty undo history around a first snapshot.
- `lib/history/commit.ts` — Adds a snapshot as a new undo step (keeps the last 200).
- `lib/history/replacePresent.ts` — Updates the current snapshot without adding a step.
- `lib/history/undo.ts` — Steps back one snapshot.
- `lib/history/redo.ts` — Steps forward one snapshot.
- `lib/history/canUndo.ts` — Whether there's a step to undo.
- `lib/history/canRedo.ts` — Whether there's a step to redo.

**Waveform** (`lib/waveform`)
- `lib/media/videoIndex/parsePacketLines.ts` — ffprobe's packet lines as typed arrays; null if any lacks a position.
- `lib/media/videoIndex/parseExtradataHex.ts` — The bytes of ffprobe's extradata hex dump.
- `lib/media/videoIndex/avcCodecString.ts` — The WebCodecs codec string (avc1.PPCCLL) from an H.264 avcC record.
- `lib/media/videoIndex/encodeVideoIndex.ts` — The packet index as one binary file: a JSON header, then aligned arrays.
- `lib/media/videoIndex/findKeyframeGap.ts` — The longest stretch, in seconds, from one keyframe to the next or to the end.
- `lib/reverse/sortByPresentation.ts` — Maps decode order to display order (they differ with B-frames).
- `lib/reverse/decodeVideoIndex.ts` — Reads the server's packet index back; null if damaged or not decodable.
- `lib/reverse/fitPicture.ts` — A picture's letterboxed box inside the canvas, like object-contain.
- `lib/reverse/pickKeptFrame.ts` — The held picture nearest a frame, when only every nth is kept.
- `lib/reverse/planRun.ts` — The packets, byte range and kept frames to show a frame and the ones back to its keyframe.
- `lib/tape/readSample.ts` — A sample between two stored ones, by linear interpolation.
- `lib/tape/smoothRate.ts` — Eases the tape's rate toward a target with a 30 ms time constant.
- `lib/tape/planChunks.ts` — Which 2 s chunks of scrub audio to fetch and drop around the tape's position.
- `lib/tape/tapeSampleRate.ts` — The scrub audio's sample rate, 48 kHz.
- `lib/tape/sampleAtFrameMiddle.ts` — The tape sample halfway through a frame, in whole-number math.
- `lib/tape/findStepSamples.ts` — What a frame step plays: the frame's exact samples, or 40 ms in an audio file.
- `lib/tape/frameAtSample.ts` — The frame a tape position falls in, in whole-number math.
- `lib/tape/handleTapeMessage.ts` — The tape's state change for each message: load or drop chunks, play, rate, stop.
- `lib/tape/initialTapeState.ts` — The tape before anything is loaded: stopped, silent, no chunks.
- `lib/tape/advanceTape.ts` — Moves the tape one block on: position, eased rate, fade, grains, and whether it's done.
- `lib/tape/advanceGrains.ts` — Moves the normal-pitch grains one block on, starting a new one each hop in its own direction.
- `lib/tape/grainStart.ts` — Where a grain starts reading, so its middle is heard at the tape's position.
- `lib/tape/chasePointer.ts` — While scrubbing, sets the tape's rate from the gliding target, or jumps a fling.
- `lib/tape/nextGlide.ts` — The scrub target's next glide toward the pointer, over the time the last move took.
- `lib/tape/glidePosition.ts` — Where the gliding scrub target is now.
- `lib/tape/audibleGain.ts` — The tape's level after its fades and, while scrubbing, its speed's level.
- `lib/tape/easeScrubLevel.ts` — Eases a scrub's level toward silence below a hundredth of normal speed, over about 10 ms.
- `lib/tape/freshGrains.ts` — Grains for a tape starting at a place, facing the way it will move.
- `lib/tape/grainHop.ts` — Output samples between grain starts (1,024, half a grain).
- `lib/tape/nextShuttleRate.ts` — J and L speeds: the chosen playback speed from still or the other way, then up the ladder to 4×.
- `lib/tape/extrapolatePosition.ts` — Where the tape is now, from its last reported place and its rate.
- `lib/tape/decodeScrubPcm.ts` — Splits 16-bit interleaved stereo into two float channels.
- `lib/tape/readTotalSamples.ts` — The file's length in samples, from a range reply's Content-Range.
- `lib/tape/tapeStep.ts` — Tape samples per output sample, scaled for the audio device's sample rate.
- `lib/meter/meterDeflection.ts` — The IEC 60268-18 meter scale: the share of the meter's height a level fills.
- `lib/meter/readPeakDecibels.ts` — The loudest sample in a run of peaks, in dBFS.
- `lib/meter/settleMeter.ts` — When playback stops, lets a meter bar fall at its usual speed and clears its peak hold at once.
- `lib/meter/findMeterPeaks.ts` — Which peaks the meter reads: what played since the last frame, or the frame on screen.
- `lib/meter/followScrub.ts` — Whether a held drag has reached new audio, half a frame or more from where it last heard.
- `lib/meter/stepMeter.ts` — One bar's ballistics: rises at once, falls from full scale to the floor in 1.5 s, 2 s peak hold and clip light.
- `lib/meter/isMeterAtRest.ts` — Whether another frame would paint the same meter, so its loop can stop.
- `lib/meter/silentChannel.ts` — A bar's state at rest, at the scale's floor.
- `lib/waveform/buildPeakPyramid.ts` — Min/max pairs per 80 samples, then halved level by level, from a whole buffer.
- `lib/waveform/createPeakBuilder.ts` — The same peaks from samples that arrive in chunks.
- `lib/waveform/selectPeakLevel.ts` — Picks the coarsest pyramid level that still has a pair per pixel.
- `lib/waveform/getWaveformColumns.ts` — One min/max pair per column of a grid fixed to the file, for the columns asked.
- `lib/waveform/visibleSampleRange.ts` — Which 48 kHz samples the view shows, or none past 30 s.
- `lib/waveform/readSampleColumns.ts` — Each column's min and max from the samples, the line between samples included.
- `lib/waveform/findSilentColumns.ts` — Which columns start inside a silence, in one walk over the sorted silences.
- `lib/waveform/getColumnSpan.ts` — Which whole waveform columns of a clip are in view, numbered from the file's start.

**Export** (`lib/export`)
- `lib/export/buildExportArgs.ts` — The cut file's ffmpeg arguments: maps, encoders, start timecode and an exact movie clock.
- `lib/export/buildCutFilter.ts` — The filter graph for an export: video cut at frames and audio at samples, the kept parts back to back.
- `lib/export/planCrossfades.ts` — Where each join's 4-frame crossfade borrows and blends its samples, so the length never changes.
- `lib/export/tidyKeptRanges.ts` — Sorts kept ranges and merges touching ones, so cut pieces alternate kept and removed.
- `lib/export/sampleAtFrameStart.ts` — The first audio sample of a frame, in whole numbers.
- `lib/export/movieTimescale.ts` — A clock both the frame rate and sample rate divide into, for exact MP4 track lengths.
- `lib/export/chooseEncoding.ts` — The container and encoders for each media export format.
- `lib/export/chooseContainer.ts` — Same as source's container: the original's, or MKV when it can't hold the codecs.
- `lib/export/sourceEncoding.ts` — Same as source: the encoders matching the original's codecs.
- `lib/export/nle/toNleTimeline.ts` — What every editor export describes: the file, its timebase and start timecode, the clips in frames, and a crossfade at each cut.
- `lib/export/nle/toSteadyEdit.ts` — A variable-rate video's edit, counted again at a standard rate for editors.
- `lib/export/nle/toSteadyRate.ts` — The standard rate for a video whose own varies.
- `lib/export/nle/findFormatName.ts` — Final Cut's name for a standard project format (FFVideoFormat1080p2997), or null.
- `lib/export/nle/toEditorRate.ts` — Writes a rate a hair off a standard one (2997/100) as that standard (30000/1001) for editors.
- `lib/export/nle/toXml.ts` — Serializes an element tree as indented XML, escaping &, <, > and quotes.
- `lib/export/nle/writeFcp7Xml.ts` — Premiere's FCP7 XML: a sequence with a video track and an audio track per channel, each clip's pieces linked; crossfades as transitions on the audio.
- `lib/export/nle/writeFcpxml.ts` — FCPXML for Final Cut Pro: an asset and a spine of clips, gaps as <gap>, exact fractional times, named project formats; with crossfades, the sound in a lane of its own.
- `lib/export/nle/writeOtio.ts` — OpenTimelineIO JSON for Resolve and other editors: video and audio tracks of clips and gaps, in frames at the file's rate, starting where Resolve reads a drop-frame start; crossfades as transitions on the audio.
- `lib/export/nle/toAudioFrames.ts` — An audio-only edit on the chosen editor rate, from its Broadcast Wave start, clips rounded outward.
- `lib/export/nle/editorFrameRates.ts` — The editor timeline rates an audio file can go out at, 29.97 by default.
- `lib/export/parseExportRequest.ts` — Checks an export request (format, kept frame ranges) with a schema and tidies the ranges.
- `lib/export/exportFileName.ts` — The download name: "interview.mov" exported as MP4 is "interview-cut.mp4".
- `lib/export/readProgressSeconds.ts` — The seconds written so far, from a chunk of ffmpeg's progress output.
- `lib/export/readStatusLines.ts` — The newest whole status line of an export's progress stream; a cut-off line waits for the next read.

**Timecode** (`lib/timecode`)
- `lib/timecode/framesToTimecode.ts` — Frame count to `HH:MM:SS:FF`, including drop-frame.
- `lib/timecode/timecodeToFrames.ts` — Timecode text back to a frame count.
- `lib/timecode/getPlaybackTimebase.ts` — The rate, drop-frame flag and start frame a file's timecode uses.
- `lib/timecode/isValidFrameRate.ts` — Whether a rate is usable (whole, positive numbers).
- `lib/timecode/isDropFrameRate.ts` — Whether a rate is 29.97 or 59.94, where drop-frame applies.
- `lib/timecode/getTimebase.ts` — The nominal frames per second (30 for 29.97).
- `lib/timecode/getDroppedPerMinute.ts` — Labels dropped each minute in drop-frame (2 at 29.97, 4 at 59.94).
- `lib/timecode/frameAtSeconds.ts` — The frame showing at a time: rounded down, with a nudge for floating-point error.
- `lib/timecode/toFramesPerSecond.ts` — A frame rate as frames per second.
- `lib/timecode/frameMiddleSeconds.ts` — The time halfway through a frame, so a seek shows exactly that frame.

**Formatting and errors** (`lib/format`, `lib/errors`)
- `lib/format/formatTimecode.ts` — Safe timecode: a placeholder instead of NaN or garbage.
- `lib/format/formatPlaybackTime.ts` — The media clock's seconds as the frame on screen, with the start timecode.
- `lib/format/formatAudioClock.ts` — An audio file's DAW-style clock: hours:minutes:seconds and hundredths after a dot.
- `lib/format/formatTimelineFrame.ts` — A timeline frame as timecode, with the start timecode and drop-frame.
- `lib/format/formatFrameRange.ts` — A frame range as "start – end" timecode.
- `lib/format/formatDuration.ts` — Safe `H:MM:SS` durations.
- `lib/clampToStep.ts` — Rounds a slider value to its step and keeps it in range.
- `lib/isWholeNonNegative.ts` — Whether a number is a whole frame count: an integer, zero or more.
- `lib/padTwo.ts` — Pads a number to two digits for timecode.
- `lib/format/emptyValue.ts` — `—`, shown for any other value that can't be computed.
- `lib/errors/errorMessages.ts` — Every short, user-facing error message by code.
- `lib/errors/getErrorMessage.ts` — The message for a code; anything unknown gets the generic one.
- `lib/errors/errorResponse.ts` — A JSON error response with code and message.

**Media** (`lib/media`)
- `lib/media/uploadMedia.ts` — Browser side: uploads a file with progress, can be canceled by a signal, and validates the reply.
- `lib/media/deleteMedia.ts` — Browser side: asks the server to delete an upload.
- `lib/media/describeVendorFormat.ts` — The way forward for Blackmagic RAW or RED R3D, which ffmpeg can't open; null otherwise.
- `lib/media/parseProbeOutput.ts` — ffprobe's JSON to the upload's details, or why it can't be used; steps below.
- `lib/media/probe/probeSchema.ts` — The parts of ffprobe's JSON the app reads, checked against named types.
- `lib/media/probe/readAudio.ts` — The first audio stream (the one used), its name, and how many there are.
- `lib/media/probe/findVideoStream.ts` — The first real video stream, skipping cover art.
- `lib/media/probe/readVideo.ts` — The video's codec (with profile, level, tag and bit depth), size and frame rate.
- `lib/media/probe/readFrameRates.ts` — The frame rate, the rate the file claims, and whether it's variable.
- `lib/media/probe/parseFrameRate.ts` — "30000/1001" to a frame rate.
- `lib/media/probe/countVideoFrames.ts` — The video track's exact frame count: counted frames first.
- `lib/media/probe/measureFrames.ts` — The frames' average rate and length, from when each is shown.
- `lib/media/probe/parseShownFrames.ts` — ffprobe's packet list to the number of frames shown and when each is.
- `lib/media/probe/parsePacketEnd.ts` — ffprobe's packet list to when the last one ends.
- `lib/media/probe/readAudioOffset.ts` — How many samples the sound starts after the first frame.
- `lib/media/probe/readDuration.ts` — A usable number of seconds from ffprobe's text.
- `lib/media/probe/parseStartTimecode.ts` — A timecode tag to a start timecode, spotting drop-frame.
- `lib/media/probe/buildMediaInfo.ts` — Puts the upload's details together; a video's length from its frames.
- `lib/media/prepareAudioFilter.ts` — The ffmpeg filter every read of the audio starts with: corrupt samples silenced, the sound lined up with the first frame.
- `lib/media/readWavDuration.ts` — A WAV's exact length from its header.
- `lib/media/parseByteRange.ts` — Parses a `Range` header for seeking.
- `lib/media/playback/toDecodingQuery.ts` — The content type naming the exact codec (avc1.640029, apch…) to ask the browser about.
- `lib/media/playback/buildCopyArgs.ts` — ffmpeg's arguments for a frame-exact H.264/AAC copy at up to 1080p.
- `lib/media/playback/readProgressFrame.ts` — The last whole frame count in a chunk of ffmpeg's progress output.
- `lib/media/playback/describeVideoCodec.ts` — The codec as an editor names it: "ProRes 422 HQ", "H.264".
- `lib/media/playback/startsApart.ts` — Whether the sound and picture start a frame or more apart.
- `lib/media/playback/needsCopy.ts` — Whether a video plays from a copy in every browser.
- `lib/media/playback/describeCopyReason.ts` — Why a file plays from a copy, for the loading notice and the viewer.
- `lib/media/mimeTypeFor.ts` — The right content type for a container.
- `lib/media/sanitizeFileName.ts` — Makes an uploaded file name safe to show and store.
- `lib/media/describeChannels.ts` — The channel badge: Mono, Stereo, or "6 ch · shown mixed".
- `lib/media/describeTrack.ts` — The track badge: which audio track is used, at three lengths.

**Server** (`lib/server`, side effects)
- `lib/server/storeUpload.ts` — The upload coordinator: check, save, inspect (probe and decode), record.
- `lib/server/saveStream.ts` — Writes an upload to disk, stopping at the size limit.
- `lib/server/isDiskFull.ts` — Whether a failure means the disk is full: Node's ENOSPC, or ffmpeg's message for it, so the upload says so instead of calling the file unreadable.
- `lib/server/probeMedia.ts` — Runs ffprobe for the details, the frames and where the sound starts, and checks float audio for corrupt samples.
- `lib/server/findInvalidSamples.ts` — Whether the audio holds a NaN or infinite sample, counted by ffmpeg.
- `lib/server/decodePlaybackAudio.ts` — Decodes audio-only files to a WAV and reads its exact length.
- `lib/server/readVideoIndex.ts` — Runs ffprobe for the video's codec setup and every packet's time, flag, position and size.
- `lib/server/cacheFile.ts` — Keeps a small file beside the upload, written whole or not at all.
- `lib/server/cacheVideoIndex.ts` — Builds the packet index and writes it next to the upload.
- `lib/server/readKeyframeGap.ts` — Reads the video's longest keyframe gap once and keeps it next to the upload.
- `lib/server/cachePoster.ts` — Saves a video's first frame as a JPEG next to the upload; nothing for audio.
- `lib/server/decodeScrubAudio.ts` — Decodes a file's audio to raw 48 kHz 16-bit stereo for the tape.
- `lib/server/makePlaybackCopy.ts` — Makes the H.264 playback copy, hardware encoder first, kept only if its frame count matches.
- `lib/server/createJobQueue.ts` — Runs ffmpeg jobs (copies, scrub audio and exports) one at a time, tracking each one's state, progress and cancel signal.
- `lib/server/jobQueue.ts` — The main job queue: encodes someone is waiting for.
- `lib/server/backgroundQueue.ts` — The background lane: playback copies that only make seeking quicker, at low CPU priority.
- `lib/server/startInLane.ts` — Starts a job in one lane, or joins it in whichever lane already has it.
- `lib/server/readSharedQueue.ts` — Keeps one job queue per lane on globalThis so every route shares it.
- `lib/server/createProcessLimit.ts` — A cap on programs running at once: up to a maximum, the rest wait in order.
- `lib/server/processLimit.ts` — The server's one process cap (half the cores, at least 2), shared by `runTool` and
  `streamTool`.
- `lib/server/copyJobId.ts` — The queue's key for an upload's playback copy.
- `lib/server/scrubJobId.ts` — The queue's key for an upload's scrub audio.
- `lib/server/readJobStatus.ts` — A job's status: done if its file exists, else what the queue says.
- `lib/server/encodePlaybackCopy.ts` — Runs one ffmpeg encode of the copy, reporting frames done; canceled by a signal.
- `lib/server/makeExport.ts` — Runs one media export: plan, encode with progress, keep the file only if ffmpeg finished.
- `lib/server/planExport.ts` — An export's files, ffmpeg arguments and length, with its filter graph written to a file.
- `lib/server/readExportSource.ts` — What an export needs from the upload's stored details: codecs, rates, start timecode.
- `lib/server/readFilterArgs.ts` — The ffmpeg option that reads a filter graph from a file, by ffmpeg version.
- `lib/server/streamJobProgress.ts` — A job's state as JSON lines until it ends; cancels the job if the page goes away.
- `lib/server/readExportDetails.ts` — A finished export's download name and path, rebuilt from its id.
- `lib/server/exportJobId.ts` — The queue's key for an export, only for a valid export id.
- `lib/server/attachmentDisposition.ts` — The Content-Disposition header that saves a download under a safe and an exact name.
- `lib/server/runFfmpegJob.ts` — Runs ffmpeg with an argument list, passing on its progress output; a signal kills it.
  A failure that wasn't a cancel logs the end of ffmpeg's errors.
- `lib/server/logToolFailure.ts` — Logs a failed ffmpeg or ffprobe job to the terminal: its name, why, and ffmpeg's last
  20 lines. Never shown in the page.
- `lib/server/readShownFrames.ts` — Counts the frames a video shows with ffprobe (no hidden ones), with their times.
- `lib/server/readPacketEnd.ts` — How long a file runs when it stores no length.
- `lib/server/readAudioStart.ts` — When a file's first decoded sample plays.
- `lib/server/readFileSize.ts` — A file's size in bytes, or null when it's missing or not a file.
- `lib/server/readMedia.ts` — Loads and validates an upload's details and paths; warns when they're there but unreadable.
- `lib/server/removeMedia.ts` — Deletes an upload's folder.
- `lib/server/createMediaId.ts` — Creates a new upload folder with a random id.
- `lib/server/isMediaId.ts` — Whether a string is a valid upload id (guards file paths).
- `lib/server/getMediaPaths.ts` — Where an upload's source, metadata and WAV live.
- `lib/server/mediaRoot.ts` — The per-user temp folder for uploads.
- `lib/server/resolveMediaRoot.ts` — Works out that folder from the environment and user id.
- `lib/server/ensureMediaRoot.ts` — Creates the folder safely (owned by us, private, not a symlink).
- `lib/server/readUploadLimit.ts` — The upload size limit (64 GiB unless configured).
- `lib/server/streamFile.ts` — Streams a file with byte ranges; opens it first, so a deleted file is a clean 404.
- `lib/server/streamSource.ts` — Streams an upload's original file.
- `lib/server/streamPcm.ts` — Streams ffmpeg-decoded samples for analysis.
- `lib/server/streamTool.ts` — Streams a command's output without a shell, once a process slot is free.
- `lib/server/readLanAccess.ts` — LAN mode's address and token, if the server was started with `pnpm dev:lan`.
- `lib/server/runTool.ts` — Runs a command with an argument list, a timeout and an output limit; never a shell. A
  named job's failure is logged.
- `lib/server/toResponseBody.ts` — Converts a Node stream into a web response body.
- `lib/server/rangeNotSatisfiable.ts` — The 416 response for a range past the end.
- `lib/server/withLocalGuard.ts` — Wraps every API route so only requests from this computer are answered.
- `lib/server/checkFfmpeg.ts` — Finds ffmpeg and ffprobe and reads their versions.
- `lib/server/parseVersion.ts` — Reads a version number from a tool's output.
- `lib/server/runStartupTasks.ts` — On start: check ffmpeg, prepare the media folder, sweep old uploads.
- `lib/server/sweepStaleMedia.ts` — Deletes upload folders untouched for a day, so files left by a crash don't pile up.

**Security** (`lib/security`)
- `lib/security/isLocalRequest.ts` — Whether a request's host, origin and fetch site all point at this computer.
- `lib/security/isLanRequest.ts` — In LAN mode, whether a request comes to the printed address with the right token.
- `lib/security/readCookie.ts` — One cookie's value from a Cookie header.
- `lib/security/buildSecurityHeaders.ts` — The CSP and other security headers sent with every page.

**Theme** (`lib/theme`)
- `lib/theme/themes.ts` — The ten themes' color tokens for light and dark.
- `lib/theme/buildThemeCss.ts` — Turns the theme data into CSS variables.
- `lib/theme/buildThemeScript.ts` — The inline script that applies the saved theme before first paint.
- `lib/theme/parseThemeId.ts` — A known theme id, or the default.
- `lib/theme/parseAppearance.ts` — A known appearance, or System.
- `lib/theme/appearances.ts` — System, light and dark.
- `lib/theme/defaultThemeId.ts` — The theme used until one is chosen.
- `lib/theme/themeStorageKey.ts` — Where the chosen theme is saved.
- `lib/theme/appearanceStorageKey.ts` — Where the chosen appearance is saved.

**Shortcut table** (`lib/shortcuts`)
- `lib/shortcuts/findAction.ts` — The action bound to a combo; Alt with a binding means the same action, ten times larger.
- `lib/shortcuts/detectPlatform.ts` — macOS and iOS use ⌘, everyone else Ctrl.
- `lib/shortcuts/defaultKeymap.ts` — Every action's default keys.
- `lib/shortcuts/actionIds.ts` — The list of every action.
- `lib/shortcuts/resolveKeymap.ts` — Merges saved overrides with the defaults, per platform, without conflicts.
- `lib/shortcuts/normalizeCombo.ts` — Writes a key combo in one fixed form, so combos compare reliably.
- `lib/shortcuts/comboFromPress.ts` — The combo a key press stands for.
- `lib/shortcuts/getComboLabelParts.ts` — A combo as display labels (⌘ on Mac, Ctrl elsewhere).
- `lib/shortcuts/findConflict.ts` — Which other action already uses a combo.
- `lib/shortcuts/shortcutCatalog.ts` — Every reassignable action, named and grouped for the shortcut editor.
- `lib/shortcuts/filterShortcuts.ts` — The editor's search over action names and keys.
- `lib/shortcuts/checkRecordedCombo.ts` — A recorded key is free, taken, reserved (built in or the browser's) or risky.
- `lib/shortcuts/decideRecordedKey.ts` — A key while recording: cancel, clear, wait for more, save or ask.
- `lib/shortcuts/describeRecordedCheck.ts` — The wording and button for a recorded key that needs a choice.
- `lib/shortcuts/resetBinding.ts` — Drops an action's saved change so it goes back to its defaults.
- `lib/shortcuts/changeBinding.ts` — Sets or clears one of an action's bindings, taking the combo from its holder.
- `lib/shortcuts/isReservedCombo.ts` — Combos that can't be reassigned.
- `lib/shortcuts/modifierOrder.ts` — Ctrl, Alt, Shift, Meta: the order combos are written in.

**Settings** (`lib/settings`)
- `lib/settings/defaultPlaybackSettings.ts` — The playback settings' defaults: Scroll at ¾, no hover line, snapping on, no skipping, no loop, 1× speed, full volume.
- `lib/settings/parsePlaybackSettings.ts` — Stored text to valid settings; each unreadable field gets its default.
- `lib/settings/playbackSpeeds.ts` — The speed menu's choices, 0.5× to 2× in quarter steps.
- `lib/settings/followOptions.ts` — The choices for Follow while playing: Scroll at ¾, Fixed playhead, Off.

**Setup** (`lib/setup`, used by `pnpm setup:system`)
- `lib/setup/pickPackageManager.ts` — This system's package manager: Homebrew, apt, dnf, pacman or winget, if installed.
- `lib/setup/findInstallCommand.ts` — The install command for ffmpeg or mkcert with that manager, as an args array.
- `lib/setup/isSupportedVersion.ts` — Whether an ffmpeg version is 6 or newer (git builds pass).

## `scripts/` — command-line helpers

- `scripts/setupSystem.ts` — `pnpm setup:system`: checks ffmpeg/ffprobe 6+ and mkcert and offers to install what's missing.
- `scripts/requireFfmpeg.ts` — Runs before `pnpm dev`, `dev:lan` and `start`; stops with a pointer to `pnpm setup:system` when ffmpeg/ffprobe 6+ is missing.
- `scripts/readPackageStatus.ts` — Whether a system package's commands run, and whether ffmpeg is new enough.
- `scripts/runQuietly.ts` — Runs a command without a shell and returns its output, or null when it fails.
- `scripts/startLan.ts` — `pnpm dev:lan`: starts the dev server on the network address with a fresh token and prints the phone link.
- `scripts/makeFixtures.ts` — Generates the test media (tones and silences with known timings) with ffmpeg.
- `scripts/fixtureSegments.ts` — The fixture's tone and silence timings.
- `scripts/silenceRanges.ts` — Where those silences fall, for tests to compare against.
- `scripts/totalSeconds.ts` — The fixture's length.
- `scripts/fixtureDirectory.ts` — Where generated fixtures are written.
- `scripts/fixturePath.ts` — The path to one fixture.
- `scripts/makeSamples.ts` — Generates spoken sample files for trying the app by hand.
- `scripts/runVerify.ts` — `pnpm verify` and `verify:quick`: the quick checks at once, then e2e; fails on any warning and records a tree that passed, for the pre-push hook to skip.
- `scripts/cleanTemp.ts` — Deletes test leftovers from the temp folder.
- `scripts/moveCard.ts` — `pnpm card`: moves an issue's card to a board column through `gh`, adding it first if needed.
- `scripts/planBoard.ts` — The board's rules, pure: the column each card's work earns, the running sprint's work in Up next, Up next's priorities from its order, Ready sorted, the queue, and the sprint's progress.
- `scripts/readBoard.ts` — Reads all the board's cards in order through `gh`, page by page, with each issue's branch, pull request, priority and sprint, and the Sprint field's sprints, checked by zod.
- `scripts/runGh.ts` — Runs `gh` with an args array and returns its output.
- `scripts/readAllPages.ts` — Reads every page of a GitHub API list, following each page's cursor until the last.
- `scripts/syncBoard.ts` — `pnpm board`: applies `planBoard` to the board and prints the corrections, the sprint's progress and the queue.
- `scripts/setSprint.ts` — `pnpm sprint`: puts issues in the running sprint, or the next with `--next`.
- `scripts/sprintTiming.ts` — Whether a sprint is past, running or upcoming on a given day, in whole days.
- `scripts/findSprint.ts` — The earliest sprint with a timing: the running one, or the next to start.
- `scripts/buildWorklet.ts` — Bundles the tape worklet into `public/worklets/tape.js`; runs before dev and build.

## `lint/` — local ESLint rules

- `lint/blankLineAroundMultiline.ts` — A blank line around each multi-line top-level statement, with a fixer; function bodies and imports keep their own spacing.
