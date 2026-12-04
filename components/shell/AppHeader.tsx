import { Download, Redo2, Undo2 } from "lucide-react";

import type { FC, ReactNode } from "react";

import SettingsMenu from "@/components/settings/SettingsMenu";
import IconButton from "@/components/ui/IconButton";

import AppearanceToggle from "./AppearanceToggle";
import MoreMenu from "./MoreMenu";

type EditHistory = {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
};
type AppHeaderProps = {
  fileName: string | null;
  fileActions: ReactNode;
  actions: ReactNode;
  history: EditHistory | null;
  exportMenu: ReactNode;
};

const exportClassName = "inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground disabled:opacity-50 pointer-coarse:h-11";

const AppHeader: FC<AppHeaderProps> = ({
  fileName,
  fileActions,
  actions,
  history,
  exportMenu,
}) => (
  <header className="flex items-center gap-1 border-b sm:gap-2 border-border px-3 py-2">
    <div className="mr-auto flex min-w-0 items-center gap-2">
      <h1 className="shrink-0 text-sm font-semibold max-sm:sr-only">
        Remove Silence
      </h1>
      <span className="truncate text-sm text-muted-foreground">
        {fileName ?? "No file open"}
      </span>
      {fileActions}
    </div>
    <IconButton
      label="Undo"
      disabled={!history?.canUndo}
      onClick={history?.onUndo}
    >
      <Undo2 className="size-4" />
    </IconButton>
    <span className="contents max-sm:hidden">
      <IconButton
        label="Redo"
        disabled={!history?.canRedo}
        onClick={history?.onRedo}
      >
        <Redo2 className="size-4" />
      </IconButton>
      <AppearanceToggle />
    </span>
    {history && (
      <span className="sm:hidden">
        <MoreMenu canRedo={history.canRedo} onRedo={history.onRedo} />
      </span>
    )}
    <SettingsMenu />
    {actions}
    {exportMenu ?? (
      <button type="button" className={exportClassName} disabled>
        <Download className="size-4" aria-hidden />
        <span className="max-sm:sr-only">Export</span>
      </button>
    )}
  </header>
);

export default AppHeader;
