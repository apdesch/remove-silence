import type { FC } from "react";

import themes from "@/lib/theme/themes";

import useTheme from "@/components/theme/useTheme";
import SheetRow from "@/components/ui/SheetRow";

import ThemeSwatches from "./ThemeSwatches";

// Every theme with its swatches; choosing one applies it at once and the
// list stays, so themes can be tried in turn.
const SheetThemeList: FC = () => {
  const { themeId, setThemeId } = useTheme();
  return (
    <div role="radiogroup" aria-label="Theme">
      {themes.map((theme) => (
        <SheetRow
          key={theme.id}
          role="radio"
          isChecked={themeId === theme.id}
          onPress={() => setThemeId(theme.id)}
        >
          <span className="flex-1">{theme.label}</span>
          <ThemeSwatches theme={theme} />
        </SheetRow>
      ))}
    </div>
  );
};

export default SheetThemeList;
