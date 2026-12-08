type FollowMode = "scroll" | "fixed" | "off";

type PlaybackSettings = Readonly<{
  follow: FollowMode;
  hoverPlayhead: boolean;
  snapping: boolean;
  skipSilences: boolean;
  loop: boolean;
  scrubAudio: boolean;
  tapePitch: boolean;
  speed: number;
  volume: number;
  // The level a drag to 0 started from, which unmuting brings back.
  volumeBeforeSilence: number;
  // Fade audio at cuts in media exports (#4).
  fadeAudio: boolean;
  // The volume meter at the timeline's edge (#6).
  volumeMeter: boolean;
}>;

const defaultPlaybackSettings: PlaybackSettings = {
  follow: "scroll",
  hoverPlayhead: false,
  snapping: true,
  skipSilences: false,
  loop: false,
  scrubAudio: true,
  tapePitch: false,
  speed: 1,
  volume: 1,
  volumeBeforeSilence: 1,
  fadeAudio: true,
  volumeMeter: true,
};

export type { FollowMode, PlaybackSettings };
export default defaultPlaybackSettings;
