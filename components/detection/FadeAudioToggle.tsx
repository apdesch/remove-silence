import type { FC } from "react";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";

const rowClassName = "flex min-h-8 cursor-pointer items-center gap-2 text-sm text-foreground pointer-coarse:min-h-11";
const boxClassName = "size-4 shrink-0 cursor-pointer accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

// Shapes exports only (#4), so it reruns nothing and stays out of Undo
// and presets; remembered per browser with the playback settings.
const FadeAudioToggle: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  const toggle = () => {
    saveSettings({ ...settings, fadeAudio: !settings.fadeAudio });
  };
  return (
    <div className="grid">
      <label className={rowClassName}>
        <input
          type="checkbox"
          checked={settings.fadeAudio}
          onChange={toggle}
          aria-describedby="fade-audio-hint"
          className={boxClassName}
        />
        Fade audio at cuts
      </label>
      <p id="fade-audio-hint" className="text-xs text-muted-foreground">
        Smooths each cut in exports so it never clicks.
      </p>
    </div>
  );
};

export default FadeAudioToggle;
