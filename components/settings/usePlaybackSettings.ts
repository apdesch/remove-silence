import type { PlaybackSettings } from "@/lib/settings/defaultPlaybackSettings";

import parsePlaybackSettings from "@/lib/settings/parsePlaybackSettings";

import createStoredText from "@/components/storage/createStoredText";
import useStoredText from "@/components/storage/useStoredText";

const storedSettings = createStoredText("playbackSettings");

const saveSettings = (settings: PlaybackSettings) => {
  storedSettings.write(JSON.stringify(settings));
};

// Parsed on each render from the stored text, so the menu and the timeline
// share one source without a context.
const usePlaybackSettings = () => {
  const stored = useStoredText(storedSettings);
  return { settings: parsePlaybackSettings(stored), saveSettings };
};

export default usePlaybackSettings;
