import { Volume2, VolumeX } from "lucide-react";
import { useContext } from "react";

import type { FC } from "react";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";

import MuteContext from "./MuteContext";

// Shows pressed whenever nothing can be heard: muted, or the slider at 0,
// where a press brings back the level the drag to 0 started from.
const MuteToggle: FC = () => {
  const mute = useContext(MuteContext);
  const { settings, saveSettings } = usePlaybackSettings();
  if (!mute) return null;
  const isSilent = mute.isMuted || settings.volume === 0;
  const toggle = () => {
    if (mute.isMuted || settings.volume > 0) return mute.toggleMute();
    saveSettings({ ...settings, volume: settings.volumeBeforeSilence });
  };
  return (
    <IconButton label="Mute" aria-pressed={isSilent} onClick={toggle}>
      {isSilent && <VolumeX className="size-4" />}
      {!isSilent && <Volume2 className="size-4" />}
    </IconButton>
  );
};

export default MuteToggle;
