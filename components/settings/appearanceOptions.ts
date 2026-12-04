import { Monitor, Moon, Sun } from "lucide-react";

import type { LucideIcon } from "lucide-react";
import type { Appearance } from "@/lib/theme/appearances";

type AppearanceOption = Readonly<{
  value: Appearance;
  label: string;
  Icon: LucideIcon;
}>;

// System, Light and Dark with their icons, shared by the Settings menu and
// the phone's Settings sheet.
const appearanceOptions: readonly AppearanceOption[] = [
  { value: "system", label: "System", Icon: Monitor },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
];

export type { AppearanceOption };
export default appearanceOptions;
