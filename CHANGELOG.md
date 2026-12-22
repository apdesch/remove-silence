# Changelog

Every notable change to Remove Silence, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions go by size: a patch (1.0.1) for copy and bug
fixes, a minor (1.1.0) for small features, a major (2.0.0) for big ones. Each version's section is also its release
notes.

## [Unreleased]

## [1.3.4] - 2026-12-22

A security update for Next.js, with the other packages brought up to date.

### Fixed

- Next.js is updated to 16.5.3 for its December security fixes
  ([#273](https://github.com/apdesch/remove-silence/issues/273)).

### Changed

- Menus, dialogs, popovers and tooltips use the newest Radix versions, with fixes for keyboard focus and screen readers.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only. In WebKit, a skip with the sound muted can pause for a moment
  ([#274](https://github.com/apdesch/remove-silence/issues/274)).
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width
  (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses its average frame rate for timecode.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.

## [1.3.3] - 2026-12-22

Fixes from a full audit: damaged recordings are handled properly, and closed or canceled files don't stay on disk.

### Fixed

- A float recording with a corrupt sample (NaN or infinity) no longer has everything after it marked as silence, and
  it exports to every format ([#264](https://github.com/apdesch/remove-silence/issues/264)).
- Canceling an upload just as it finishes no longer leaves the file in the temp folder
  ([#265](https://github.com/apdesch/remove-silence/issues/265)).
- Closing a file while something is still being written for it no longer leaves its folder behind
  ([#267](https://github.com/apdesch/remove-silence/issues/267)).

### Changed

- Next.js's anonymous usage reports are turned off
  ([#266](https://github.com/apdesch/remove-silence/issues/266)).

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width
  (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses its average frame rate for timecode.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.

## [1.3.2] - 2026-12-15

Two fixes to what gets cut and exported: a video's silent ending is removed, and the Other editors timeline
describes its crossfades in full.

### Fixed

- When a video runs on after its audio ends, the silent ending is now found and removed like any other silence
  ([#259](https://github.com/apdesch/remove-silence/issues/259)).
- The Other editors timeline now describes each crossfade the way Avid Media Composer requires; without it, Avid
  rejected the file. The result hasn't been checked in Avid
  ([#257](https://github.com/apdesch/remove-silence/issues/257)).

### Changed

- The export menu and the README no longer list Avid, since its import of our timelines was never confirmed.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width
  (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses its average frame rate for timecode.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.

## [1.3.1] - 2026-12-14

A fix found in real use: skipping silences no longer freezes on videos whose keyframes are far apart.

### Fixed

- Skipping silences no longer freezes for a moment in Firefox on videos whose keyframes are far apart: they play from
  a playback copy made in the background, which takes over at the next skip or pause.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width
  (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses its average frame rate for timecode.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.

## [1.3.0] - 2026-12-12

Edit the silences directly: the timeline drops clips, ripple delete and Leave gaps for splitting, adding, drawing and
trimming silences, editor timelines carry crossfades, and long files, MP4 audio offsets, phones and the zoomed-in
waveform behave.

### Added

- Every editor timeline carries a short audio crossfade at each cut when Fade audio at cuts is on, so the cuts never
  click.
- Split or add (B): on a silence it splits it in two and selects the half after the split; over sound it adds half a
  second of silence. One button in the toolbar shows which it will do.
- Mark as silent: select the sound between two silences and press Delete to join the three into one.
- Silences you add or mark stay when you move a slider.
- Clicking a silence or a sound moves the playhead there.
- Drag on a sound to draw a silence over just the part you want removed. On touch, hold for a moment, then drag.
- Select a sound to trim it from either side: its handles move the silences beside it. A silence or sound dragged to
  nothing goes, and what was on either side joins, as does a silence's edge dragged into the next silence.

### Changed

- Zoom in and out (the buttons, = and −) keep the playhead in place, or the middle of the view when the playhead
  is scrolled out of sight.
- Fade audio at cuts blends over 4 frames instead of 2, the same in every export: Final Cut takes nothing shorter.
- Export to editor lists three: Adobe Premiere Pro, Final Cut Pro and Other editors, which DaVinci Resolve and Avid
  open. Avid gets OpenTimelineIO instead of an EDL, so its timelines carry the crossfades too.

### Removed

- Leave gaps: every cut now closes up, in the timeline and every export.
- Ripple delete and the cut view: the timeline always shows the whole file, and every export cuts the silences out.
  Clips and Split clip are gone with it.

### Fixed

- Zoomed in, the waveform keeps its fine drawing at the file's end and at every zoom level, instead of popping to
  the coarse one, and no longer floods the app's server with requests near the end of the file.
- At the very end of the file, the edit button no longer offers Add silent region with nothing to add, and Next edge
  (↑) lands on the end instead of one frame short.
- While the window is resized, the playhead stays in its place on the timeline instead of catching up after.
- The waveform stays in step with the silences while scrolling a zoomed-in timeline, and stays sharp through every
  zoom step.
- On an iPhone, a video shows its first frame at once and follows the playhead from the first touch, instead
  of staying black.
- On a phone, dragging the playhead of a zoomed-in timeline moves it instead of scrolling the timeline.
- Zoom to fit after zooming all the way in no longer leaves the waveform and silences empty or out of place.
- Scrubbing with Tape-style pitch no longer goes silent after holding the playhead at the very start or end of the
  file.
- On a very short silence, a press near either edge grabs that edge's handle, not the other one.
- The waveform dims under a silence while its edge is dragged, not only once it's let go.
- A VP8 WebM exports as Same as source. Before, every one failed. It also plays directly in browsers that can, and
  opens at its exact length.
- Every other file that opens exports as Same as source too: a container that can't hold the file's codecs comes out
  as MKV.
- AVCHD, MPEG-TS and some MPEG videos get their playback copy, which was always thrown away.
- A video whose sound and picture start at different times keeps them in sync: its silences, scrubbing and exports now
  match the picture exactly. Before, the sound was off by the difference.
- A video trimmed without re-encoding has the right length. Frames hidden before its start were counted, so it could
  look seconds longer than it is.
- A variable frame rate MKV, WebM or other video exports in sync, not only MP4 and MOV. Before, its picture could be
  seconds from its sound.
- WebM recordings that store no length, as some browsers make them, open.
- The playback copy of a video whose frame rate varies shows each frame at its exact time. Before, frames could be up
  to a tenth of a second off.
- Long files open with far less memory: a 3-hour stereo file peaked at about 4 GB in the browser tab while it
  opened, and now stays near 500 MB.
- In Chrome, a video with several audio tracks plays the one on the timeline. Before, when the file marked another
  track to play first, Chrome played that one instead.
- Selecting the last silence no longer shifts the timeline: its trim handle used to widen the track.
- The timeline has the same space on both sides of the track; it sat closer to the volume meter.
- The waveform and the volume meter line up with the silences in a video whose sound is longer or shorter than its
  picture. Before, they drifted further off toward the end.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width
  (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses its average frame rate for timecode.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.

## [1.2.2] - 2026-12-10

More fixes found in real use: playback glides past silences, frame steps play their audio, variable frame rate videos
stay in sync, and the first scrub on a long video is ready when it opens.

### Added

- Frame steps (← and →) play the frame they land on, so you can find where a word starts by ear. Turn it off with
  Scrub audio, in Settings.
- A file with several audio tracks says which one is used, beside Mono or Stereo on the timeline.

### Changed

- The up and down arrows stop at every edge: where each silence starts and ends, and each split. Up goes forward and
  down goes back, the other way round from before.
- The Export menu's OpenTimelineIO row is now Other editors.

### Fixed

- The first scrub or reverse on a long video plays at once. The wait is now a step on the loading bar, Preparing audio.
- Cancel on the loading bar always goes back to the start. While a playback copy was being made, it opened the editor
  instead, without a picture.
- After clicking an audio file's waveform, the arrow keys step one frame, as they do everywhere else, instead of a
  second.
- DaVinci Resolve finds the video by itself when the timeline is saved beside it. It now gets an OpenTimelineIO file
  instead of FCPXML.
- Skip silences no longer pauses at each skip in a video: the sound and the picture run straight on.
- Exporting a video whose frame rate varies (common on phones and in screen recordings) keeps the picture in sync with
  the sound. Before, it could drift by seconds, and some of these files couldn't be exported at all.
- Editor timelines of a video whose frame rate varies play at the right speed. They used its average rate, which editors
  don't support, so Resolve played one at 24 fps.
- The volume meter always falls to rest when the sound stops. In browsers that blur their clock against fingerprinting
  (LibreWolf, Tor), it could stay lit.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **Very long files** (2–3 hours) use a lot of memory during analysis, about 1.4 GB for three hours ([#29](https://github.com/apdesch/remove-silence/issues/29)).
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width,
  and the Avid EDL can't carry those rates (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses its average frame rate for timecode. An MKV one still exports
  with the picture out of sync ([#196](https://github.com/apdesch/remove-silence/issues/196)).
- **Several audio tracks:** only the first is analyzed, with its channels mixed together. Chrome can play a different
  one ([#193](https://github.com/apdesch/remove-silence/issues/193)).
- **MP4 and MOV edit lists** that start the audio later or earlier than the video are read as if both start
  together ([#152](https://github.com/apdesch/remove-silence/issues/152)).

## [1.2.1] - 2026-12-09

Fixes found in real use: scrubbing plays exactly what's under the playhead, the waveform is exact at every zoom, and
a set of smaller fixes.

### Changed

- Skip silences is on by default, so playback already sounds like the export.
- Detection listens above 80 Hz, so low rumble under the speech (traffic, air conditioning, a desk knock) counts as
  silence. The waveform and the meter still show the audio as it is.

### Fixed

- Scrubbing plays exactly the audio under the playhead: the sound moves with your hand at normal pitch, backward too,
  and lands where the playhead stops. Slow drags play smoothly, with no pops or stutter, and the playhead stays on
  the pointer.
- A click on the ruler moves the playhead and plays nothing; only a drag scrubs.
- The waveform is exact at every zoom: zoomed in, it's drawn from every sample and stays a filled shape, instead of a
  smoothed outline.
- Tape-style pitch now applies to scrubbing too, with a smooth, gliding pitch that stops when your hand does.
- The volume meters fall to rest when the sound stops, and dim while muted.
- Undo takes back a slider change straight away, without clicking somewhere else first.
- Clicking the viewer's waveform while zoomed in brings the playhead into view in the timeline.
- A stray drag across the app no longer selects its text and controls.
- A full disk says so, instead of calling the file unreadable.
- Maximum zoom on a very long file stays within the browser's limit, so the timeline always draws.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **Very long files** (2–3 hours) use a lot of memory during analysis, about 1.4 GB for three hours ([#29](https://github.com/apdesch/remove-silence/issues/29)).
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width,
  and the Avid EDL can't carry those rates (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses the average frame rate for timecode and editor exports.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.
- **The first reverse or scrub** on a long video waits a few seconds while its audio is prepared, with no status
  shown.
- **MP4 and MOV edit lists** that start the audio later or earlier than the video are read as if both start
  together ([#152](https://github.com/apdesch/remove-silence/issues/152)).

## [1.2.0] - 2026-12-06

Hear it: audio that fades at every cut, so nothing clicks, and a volume meter at the timeline's edge.

### Added

- Fade audio at cuts, in Detection and on by default: exports blend each cut with a 2-frame crossfade, like
  DaVinci Resolve's, so a cut never clicks, and the length and every timecode stay the same. With Leave gaps, the
  audio fades out into each gap and back in.
- A volume meter at the timeline's right edge: left and right levels at the playhead, with green, yellow and red
  zones, a peak hold, peak numbers that turn red when the audio clips, and the silence threshold marked on its scale.
  It follows playback, reverse play and scrubbing, and sits in the same place at every width, slimmer on a phone.
  Turn it off in Settings › Playback.

### Changed

- The transport and the timeline's toolbar stay on one row from tablet width up, so resizing the window no longer
  moves the picture or the timeline. Skip silences is an icon button, the silence stepper reads `2/3` at a fixed
  width, and a speaker button opens a vertical volume slider.
- The timeline's toolbar shows a `Timeline` heading and the Mono or Stereo badge instead of "Track 1". Delete is the
  first tool, grayed out until something is selected. On phones the zoom buttons give way to pinching.
- Mute moved from the timeline into the volume popover; M still mutes.
- The header is the same height at every size, with a mouse or on a touch screen.
- The timeline's ruler stays sharp while the window is resized, and keeps the same labels through a small resize or
  zoom.

### Removed

- Keep, and its T shortcut: it did the same as deleting a silence's marker, which leaves that pause in.

### Fixed

- Final Cut Pro and DaVinci Resolve timelines state the file's own audio sample rate, such as 44.1 kHz, instead of
  always 48 kHz.
- Resizing the window with a file open no longer wobbles: the waveforms are redrawn once the resize stops, instead of
  up to three times a frame while it's dragged.
- The Settings, Speed, More export options and Dismiss buttons show a tooltip like the other buttons. A tooltip no
  longer pops up after choosing from a menu or closing the volume popover with the mouse.
- Phones and iPads can mute again: a Mute button sits at the end of a phone's second row, and on iPhone and iPad,
  where the volume can't be set, the speaker button mutes.
- The file's length after the timecode (`/ 00:01:29:20`) could wrap onto a line of its own; it now shows only when
  the transport has room for it on one line.
- In Firefox, the Export button's label could wrap onto two lines once it named the last export ("Export same
  format"): the header squeezed it 2 px narrower than its text.
- On phones and tablets, dragging the timeline taller no longer pushes the video out of view: the picture keeps at
  least 120 px and the transport stays whole, as on wide screens.
- WAV and QuickTime exports keep the source's own audio format, so a 32-bit float recording stays 32-bit float and
  its peaks above full scale are no longer clipped at 24-bit.
- A timecode label that doesn't fit at the ruler's right edge is left out instead of cut off.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **Very long files** (2–3 hours) use a lot of memory during analysis, about 1.4 GB for three hours ([#29](https://github.com/apdesch/remove-silence/issues/29)).
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width,
  and the Avid EDL can't carry those rates (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses the average frame rate for timecode and editor exports.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.
- **The first reverse or scrub** on a long video waits a few seconds while its audio is prepared, with no status
  shown.
- **Maximum zoom** on a very long file can hit the browser's limit on scroll width.

## [1.1.0] - 2026-12-05

See and cut: real waveforms, a blade tool and a resizable timeline, to find and cut a cough mid-sentence.

### Added

- The timeline and the audio-only stage draw audio as one continuous waveform shape, as editors and DAWs do,
  instead of separate bars, so you can see where a word starts and ends.
- Drag the gap above the timeline to make it taller or shorter, so the waveform can be as big as the job needs; the
  viewer takes the rest and keeps at least 120 px. The height is remembered. Double-click the grip (or press Home on
  it) to go back to the default; arrow keys resize it too.
- A blade: B (or the Split clip button) splits the clip under the playhead, so part of it, a cough or a pop inside
  speech, can be selected and deleted on its own. B on a split joins the pieces again. Works before and after a cut,
  and undo reverts it.
- Clips draw with their own edge and rounded corners and touch, so every cut, a removed silence or a blade split,
  shows as a notch between two clips.
- The timeline's ruler is taller, with longer, clearer tick marks and larger timecode labels.

### Changed

- Before a file is open, the header shows only the title and its menus, without "No file open".

### Fixed

- Dragging the timeline taller on a wide screen stops just below the Threshold field, so Detection's main control
  stays in view.
- The progress bar no longer jumps when an upload hands over to making a playback copy (a ProRes .mov, for
  example): both steps share one layout, with the bar fixed in the middle of the panel.
- Shift+J (or J) pressed just after starting playback sometimes played forward instead of reversing in WebKit, the
  engine behind Safari: the browser resumed on its own right after the pause, and that was taken as a press of Play.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **Very long files** (2–3 hours) use a lot of memory during analysis, about 1.4 GB for three hours ([#29](https://github.com/apdesch/remove-silence/issues/29)).
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width,
  and the Avid EDL can't carry those rates (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses the average frame rate for timecode and editor exports.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.
- **The first reverse or scrub** on a long video waits a few seconds while its audio is prepared, with no status
  shown.
- **Maximum zoom** on a very long file can hit the browser's limit on scroll width.

## [1.0.1] - 2026-12-04

Fixes and polish after 1.0.0: clearer first steps, ffmpeg kept in check, and errors that explain themselves.

### Changed

- A video with no audio track now opens a dialog that says why (slow-motion clips often record no sound) and offers
  to choose another file, instead of a line that was easy to miss.
- Before a file is open, the app shows only a heading and the upload panel, instead of empty editor panels with
  notes about what appears later. A file can be dropped anywhere in the window.

### Security

- Many uploads at once no longer start an unlimited number of ffmpeg processes: they share a cap of half the
  computer's cores, so it stays usable.

### Fixed

- When ffmpeg fails, the server's terminal now shows why (the end of ffmpeg's error output), for bug reports; the
  page's message is unchanged.
- Pressing J (or Shift+J) right after L no longer stops the reverse it just started on a busy computer or phone.
- On touch screens the Settings and Export buttons are full-size tap targets (44 px) like the rest of the header;
  Settings was smaller, and got squeezed on a phone with a file open.

### Known issues

- **Safari and iPhone** are tested with WebKit on Linux, which can't check volume, ProRes playback or a seek to the
  very end; those are checked in Chromium only.
- **Very long files** (2–3 hours) use a lot of memory during analysis, about 1.4 GB for three hours ([#29](https://github.com/apdesch/remove-silence/issues/29)).
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width,
  and the Avid EDL can't carry those rates (not planned, [#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned for 4.0.0 ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses the average frame rate for timecode and editor exports.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.
- **The first reverse or scrub** on a long video waits a few seconds while its audio is prepared, with no status
  shown.
- **Maximum zoom** on a very long file can hit the browser's limit on scroll width.

## [1.0.0] - 2026-12-02

The first public release of Remove Silence: cut the pauses out of spoken audio and video, frame-exact, without
leaving your computer.

### Added

- **Live silence detection:** threshold, pre head, post tail and minimum to strip, with results as you drag, and
  saved presets.
- **An editor's timeline:** waveform, zoom, snapping, trim handles, keep or remove each silence, ripple delete or
  leave gaps, and undo for everything.
- **Playback like a pro video editor:** J/K/L shuttle with real reversed audio, audio scrubbing (drag the playhead
  to hear the speech under it), Skip silences and a silence stepper.
- **Exact timecode:** lengths come from decoded samples and counted frames; drop-frame and start timecode supported.
- **Any format ffmpeg reads:** files the browser can't play (ProRes, DNxHR, MPEG-2, 10-bit 4:2:2) get a frame-exact
  playback copy automatically. See [Supported files](https://github.com/apdesch/remove-silence#supported-files).
- **Exports:** a finished file (same as source, MP4, QuickTime ProRes, WAV, MP3 or Ogg), or a timeline for DaVinci
  Resolve, Premiere Pro, Final Cut Pro, Avid (EDL) or OpenTimelineIO.
- **Yours to shape:** every shortcut rebindable, ten themes in light and dark, and the full editor on a phone or
  tablet (`pnpm dev:lan`).
- **Private by design:** a local server on 127.0.0.1 only; nothing leaves your computer.

### Known issues

- **Safari and iPhone** aren't covered by the automated tests yet ([#14](https://github.com/apdesch/remove-silence/issues/14)); desktop Chromium and Android Chrome are.
- **Very long files** (2–3 hours) use a lot of memory during analysis, about 1.4 GB for three hours ([#29](https://github.com/apdesch/remove-silence/issues/29)).
- **Avid EDL and OpenTimelineIO** exports follow their specs but haven't been checked by importing into Avid,
  Premiere and Resolve yet ([#17](https://github.com/apdesch/remove-silence/issues/17), [#18](https://github.com/apdesch/remove-silence/issues/18)). The Resolve, Premiere and Final Cut XML exports have.
- **High frame rates** above 60 fps aren't tested yet; at 100 fps and up the timecode's frame field changes width,
  and the Avid EDL can't carry those rates ([#27](https://github.com/apdesch/remove-silence/issues/27)).
- **Camera raw** (Blackmagic RAW, RED R3D, ARRIRAW, Sony X-OCN, Canon Cinema RAW Light, ProRes RAW) can't be opened;
  export a ProRes or H.264 copy first. Optional BRAW and R3D support is planned ([#9](https://github.com/apdesch/remove-silence/issues/9)).
- **Variable frame rate** video (common on phones) uses the average frame rate for timecode and editor exports.
- **Several audio tracks:** only the first is analyzed, with its channels mixed together.
- **The first reverse or scrub** on a long video waits a few seconds while its audio is prepared, with no status
  shown.
- **Maximum zoom** on a very long file can hit the browser's limit on scroll width.

[Unreleased]: https://github.com/apdesch/remove-silence/compare/v1.3.4...HEAD
[1.3.4]: https://github.com/apdesch/remove-silence/compare/v1.3.3...v1.3.4
[1.3.3]: https://github.com/apdesch/remove-silence/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/apdesch/remove-silence/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/apdesch/remove-silence/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/apdesch/remove-silence/compare/v1.2.2...v1.3.0
[1.2.2]: https://github.com/apdesch/remove-silence/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/apdesch/remove-silence/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/apdesch/remove-silence/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/apdesch/remove-silence/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/apdesch/remove-silence/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/apdesch/remove-silence/releases/tag/v1.0.0
