import type { FC } from "react";
import { Magnet } from "lucide-react";
import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import IconButton from "@/components/ui/IconButton";

const SnappingToggle: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  return (
    <IconButton
      label="Snapping"
      aria-pressed={settings.snapping}
      onClick={() => {
        saveSettings({ ...settings, snapping: !settings.snapping });
      }}
    >
      <Magnet className="size-4" />
    </IconButton>
  );
};

export default SnappingToggle;
