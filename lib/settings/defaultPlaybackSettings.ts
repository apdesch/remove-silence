type FollowMode = "scroll" | "fixed" | "off";
type PlaybackSettings = Readonly<{
  follow: FollowMode;
  hoverPlayhead: boolean;
  snapping: boolean;
  skipSilences: boolean;
  loop: boolean;
}>;

const defaultPlaybackSettings: PlaybackSettings = {
  follow: "scroll",
  hoverPlayhead: false,
  snapping: true,
  skipSilences: false,
  loop: false,
};

export type { FollowMode, PlaybackSettings };
export default defaultPlaybackSettings;
