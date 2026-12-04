import { ChevronRight } from "lucide-react";

import type { FC } from "react";

import themes from "@/lib/theme/themes";

import useTheme from "@/components/theme/useTheme";
import SheetButton from "@/components/ui/SheetButton";

import SheetAppearance from "./SheetAppearance";
import SheetPlayback from "./SheetPlayback";
import ThemeSwatches from "./ThemeSwatches";

type SheetPage = "main" | "theme";
type PageProps = { onPage: (page: SheetPage) => void };

const currentClassName = "ml-auto flex items-center gap-2 text-sm text-muted-foreground";

const ThemeRow: FC<PageProps> = ({ onPage }) => {
  const { themeId } = useTheme();
  const current = themes.find((theme) => theme.id === themeId);
  return (
    <SheetButton onPress={() => onPage("theme")}>
      Theme
      <span className={currentClassName}>
        {current?.label}
        {current && <ThemeSwatches theme={current} />}
        <ChevronRight className="size-4" aria-hidden />
      </span>
    </SheetButton>
  );
};

type SheetMainPageProps = PageProps & { onShortcuts: () => void };

// The sheet's first page: everything the Settings menu holds, in order.
const SheetMainPage: FC<SheetMainPageProps> = ({ onPage, onShortcuts }) => (
  <>
    <SheetAppearance />
    <div className="mt-1" />
    <ThemeRow onPage={onPage} />
    <div className="my-1.5 h-px bg-border" />
    <SheetPlayback />
    <div className="my-1.5 h-px bg-border" />
    <SheetButton onPress={onShortcuts}>
      <span className="size-4" aria-hidden />
      Keyboard shortcuts…
    </SheetButton>
  </>
);

export type { SheetPage };
export default SheetMainPage;
