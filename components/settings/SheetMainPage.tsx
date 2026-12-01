import type { FC } from "react";
import { ChevronRight } from "lucide-react";
import useTheme from "@/components/theme/useTheme";
import themes from "@/lib/theme/themes";
import SheetAppearance from "./SheetAppearance";
import SheetPlayback from "./SheetPlayback";
import ThemeSwatches from "./ThemeSwatches";

type SheetPage = "main" | "theme";
type PageProps = { onPage: (page: SheetPage) => void };

const navRowClassName = "flex min-h-11 w-full items-center gap-3 rounded-md px-2 text-left text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted";

const ThemeRow: FC<PageProps> = ({ onPage }) => {
  const { themeId } = useTheme();
  const current = themes.find((theme) => theme.id === themeId);
  return (
    <button
      type="button"
      onClick={() => onPage("theme")}
      className={`${navRowClassName} mt-1`}
    >
      Theme
      <span className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
        {current?.label}
        {current && <ThemeSwatches theme={current} />}
        <ChevronRight className="size-4" aria-hidden />
      </span>
    </button>
  );
};

type SheetMainPageProps = PageProps & { onShortcuts: () => void };

// The sheet's first page: everything the Settings menu holds, in order.
const SheetMainPage: FC<SheetMainPageProps> = ({ onPage, onShortcuts }) => (
  <>
    <SheetAppearance />
    <ThemeRow onPage={onPage} />
    <div className="my-1.5 h-px bg-border" />
    <SheetPlayback />
    <div className="my-1.5 h-px bg-border" />
    <button type="button" onClick={onShortcuts} className={navRowClassName}>
      <span className="size-4" aria-hidden />
      Keyboard shortcuts…
    </button>
  </>
);

export type { SheetPage };
export default SheetMainPage;
