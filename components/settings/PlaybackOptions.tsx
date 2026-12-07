import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

import type { FC } from "react";
import type { FollowMode } from "@/lib/settings/defaultPlaybackSettings";

import followOptions from "@/lib/settings/followOptions";

import DropdownMenuCheckboxItem from "@/components/ui/DropdownMenuCheckboxItem";
import DropdownMenuLabel from "@/components/ui/DropdownMenuLabel";
import DropdownMenuRadioItem from "@/components/ui/DropdownMenuRadioItem";
import keepMenuOpen from "@/components/ui/keepMenuOpen";

import TapePitchLabel from "./TapePitchLabel";
import usePlaybackSettings from "./usePlaybackSettings";

const toFollowMode = (value: string): FollowMode => {
  const option = followOptions.find((candidate) => candidate.value === value);
  return option?.value ?? "scroll";
};

const PlaybackOptions: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  return (
    <>
      <DropdownMenuLabel>Follow while playing</DropdownMenuLabel>
      <DropdownMenu.RadioGroup
        value={settings.follow}
        onValueChange={(value) => {
          saveSettings({ ...settings, follow: toFollowMode(value) });
        }}
      >
        {followOptions.map((option) => (
          <DropdownMenuRadioItem
            key={option.value}
            value={option.value}
            onSelect={keepMenuOpen}
          >
            {option.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenu.RadioGroup>
      <DropdownMenuCheckboxItem
        checked={settings.hoverPlayhead}
        onCheckedChange={(checked) => {
          saveSettings({ ...settings, hoverPlayhead: checked });
        }}
        onSelect={keepMenuOpen}
      >
        Hover playhead
      </DropdownMenuCheckboxItem>
      <DropdownMenuCheckboxItem
        checked={settings.scrubAudio}
        onCheckedChange={(checked) => {
          saveSettings({ ...settings, scrubAudio: checked });
        }}
        onSelect={keepMenuOpen}
      >
        Scrub audio
      </DropdownMenuCheckboxItem>
      <DropdownMenuCheckboxItem
        checked={settings.tapePitch}
        onCheckedChange={(checked) => {
          saveSettings({ ...settings, tapePitch: checked });
        }}
        onSelect={keepMenuOpen}
      >
        <TapePitchLabel />
      </DropdownMenuCheckboxItem>
      <DropdownMenuCheckboxItem
        checked={settings.volumeMeter}
        onCheckedChange={(checked) => {
          saveSettings({ ...settings, volumeMeter: checked });
        }}
        onSelect={keepMenuOpen}
      >
        Volume meter
      </DropdownMenuCheckboxItem>
    </>
  );
};

export default PlaybackOptions;
