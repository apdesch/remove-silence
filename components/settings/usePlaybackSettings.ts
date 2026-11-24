import { useSyncExternalStore } from "react";
import type { PlaybackSettings } from "@/lib/settings/defaultPlaybackSettings";
import parsePlaybackSettings from "@/lib/settings/parsePlaybackSettings";
import playbackSettingsKey from "@/lib/settings/playbackSettingsKey";

const changeEvent = "playbacksettingschange";

const subscribe = (onChange: () => void) => {
  window.addEventListener(changeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
};

const readStored = () => {
  try {
    return localStorage.getItem(playbackSettingsKey);
  } catch {
    return null;
  }
};

const saveSettings = (settings: PlaybackSettings) => {
  try {
    localStorage.setItem(playbackSettingsKey, JSON.stringify(settings));
  } catch {
    // Storage is blocked: nothing to share, so the defaults stay.
  }
  window.dispatchEvent(new Event(changeEvent));
};

// The stored text is the snapshot (a stable string), parsed on each render,
// so the menu and the timeline share one source without a context.
const usePlaybackSettings = () => {
  const stored = useSyncExternalStore(subscribe, readStored, () => null);
  return { settings: parsePlaybackSettings(stored), saveSettings };
};

export default usePlaybackSettings;
