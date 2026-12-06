import type { FC } from "react";

import followOptions from "@/lib/settings/followOptions";

import SheetHeading from "@/components/ui/SheetHeading";
import SheetRow from "@/components/ui/SheetRow";

import TapePitchLabel from "./TapePitchLabel";
import usePlaybackSettings from "./usePlaybackSettings";

type Toggle = "hoverPlayhead" | "scrubAudio" | "tapePitch" | "volumeMeter";

// The sheet's playback settings: follow while playing, then the toggles,
// the same choices as the menu's PlaybackOptions.
const SheetPlayback: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  const flip = (toggle: Toggle) => {
    saveSettings({ ...settings, [toggle]: !settings[toggle] });
  };
  return (
    <>
      <SheetHeading id="sheet-follow">Follow while playing</SheetHeading>
      <div role="radiogroup" aria-labelledby="sheet-follow">
        {followOptions.map((option) => (
          <SheetRow
            key={option.value}
            role="radio"
            isChecked={settings.follow === option.value}
            onPress={() => saveSettings({ ...settings, follow: option.value })}
          >
            {option.label}
          </SheetRow>
        ))}
      </div>
      <div className="my-1.5 h-px bg-border" />
      <SheetRow
        role="checkbox"
        isChecked={settings.hoverPlayhead}
        onPress={() => flip("hoverPlayhead")}
      >
        Hover playhead
      </SheetRow>
      <SheetRow
        role="checkbox"
        isChecked={settings.scrubAudio}
        onPress={() => flip("scrubAudio")}
      >
        Scrub audio
      </SheetRow>
      <SheetRow
        role="checkbox"
        isChecked={settings.tapePitch}
        onPress={() => flip("tapePitch")}
      >
        <TapePitchLabel />
      </SheetRow>
      <SheetRow
        role="checkbox"
        isChecked={settings.volumeMeter}
        onPress={() => flip("volumeMeter")}
      >
        Volume meter
      </SheetRow>
    </>
  );
};

export default SheetPlayback;
