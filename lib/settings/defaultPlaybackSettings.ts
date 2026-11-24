type FollowMode = "scroll" | "fixed" | "off";
type PlaybackSettings = Readonly<{
  follow: FollowMode;
  hoverPlayhead: boolean;
  snapping: boolean;
}>;

const defaultPlaybackSettings: PlaybackSettings = {
  follow: "scroll",
  hoverPlayhead: false,
  snapping: true,
};

export type { FollowMode, PlaybackSettings };
export default defaultPlaybackSettings;
