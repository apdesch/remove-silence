import type { FollowMode } from "./defaultPlaybackSettings";

type FollowOption = Readonly<{ value: FollowMode; label: string }>;

// The choices for "Follow while playing", shared by the Settings menu and
// the phone's Settings sheet.
const followOptions: readonly FollowOption[] = [
  { value: "scroll", label: "Scroll at ¾" },
  { value: "fixed", label: "Fixed playhead" },
  { value: "off", label: "Off" },
];

export default followOptions;
