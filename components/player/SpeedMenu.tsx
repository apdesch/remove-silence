import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

import type { FC } from "react";

import playbackSpeeds from "@/lib/settings/playbackSpeeds";

import usePlaybackSettings from "@/components/settings/usePlaybackSettings";
import ButtonTooltip from "@/components/ui/ButtonTooltip";
import DropdownMenuContent from "@/components/ui/DropdownMenuContent";
import DropdownMenuLabel from "@/components/ui/DropdownMenuLabel";
import DropdownMenuRadioItem from "@/components/ui/DropdownMenuRadioItem";

const triggerClassName = "inline-flex h-8 min-w-16 items-center justify-center rounded-md border border-border px-3 text-sm font-medium whitespace-nowrap text-muted-foreground tabular-nums hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[state=open]:border-primary data-[state=open]:bg-primary data-[state=open]:text-primary-foreground pointer-coarse:h-11";

const toLabel = (speed: number) => `${speed}×`;

const toSpeed = (value: string) => {
  const speed = Number(value);
  return playbackSpeeds.includes(speed) ? speed : 1;
};

const SpeedMenu: FC = () => {
  const { settings, saveSettings } = usePlaybackSettings();
  const label = toLabel(settings.speed);
  return (
    <DropdownMenu.Root>
      <ButtonTooltip label="Playback speed">
        <DropdownMenu.Trigger
          aria-label={`Speed, ${label}`}
          className={triggerClassName}
        >
          {label}
        </DropdownMenu.Trigger>
      </ButtonTooltip>
      <DropdownMenuContent align="start">
        <DropdownMenuLabel>Playback speed</DropdownMenuLabel>
        <DropdownMenu.RadioGroup
          value={String(settings.speed)}
          onValueChange={(value) => {
            saveSettings({ ...settings, speed: toSpeed(value) });
          }}
        >
          {playbackSpeeds.map((speed) => (
            <DropdownMenuRadioItem
              key={speed}
              value={String(speed)}
            >
              {toLabel(speed)}
              {speed === 1 && (
                <span className="ml-auto text-xs text-muted-foreground">
                  Normal
                </span>
              )}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenu.RadioGroup>
      </DropdownMenuContent>
    </DropdownMenu.Root>
  );
};

export default SpeedMenu;
