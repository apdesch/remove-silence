import { Redo2, Undo2 } from "lucide-react";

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

type EditControlsProps = { history: EditHistory };

type AppHeaderProps = {
  fileName: string | null;
  fileActions: ReactNode;
  actions: ReactNode;
  history: EditHistory | null;
  exportMenu: ReactNode;
};

// Before a file is open there's nothing to undo or export, so only the
// theme and settings show, the theme in the header even on a phone.
const EditControls: FC<EditControlsProps> = ({ history }) => (
  <>
    <IconButton
      label="Undo"
      disabled={!history.canUndo}
      onClick={history.onUndo}
    >
      <Undo2 className="size-4" />
    </IconButton>
    <span className="contents max-sm:hidden">
      <IconButton
        label="Redo"
        disabled={!history.canRedo}
        onClick={history.onRedo}
      >
        <Redo2 className="size-4" />
      </IconButton>
      <AppearanceToggle />
    </span>
    <span className="sm:hidden">
      <MoreMenu canRedo={history.canRedo} onRedo={history.onRedo} />
    </span>
  </>
);

// One height at every size (DESIGN_SPEC §7): a touch screen's 44 px buttons
// fill it with 8 px to spare, and a mouse's 32 px buttons sit centered.
const headerClassName = "flex h-15 shrink-0 items-center gap-1 border-b border-border px-3 sm:gap-2";

const AppHeader: FC<AppHeaderProps> = ({
  fileName,
  fileActions,
  actions,
  history,
  exportMenu,
}) => (
  <header className={headerClassName}>
    <div className="mr-auto flex min-w-0 items-center gap-2">
      <h1 className="shrink-0 text-sm font-semibold max-sm:sr-only">
        Remove Silence
      </h1>
      {fileName && (
        <span className="truncate text-sm text-muted-foreground select-text">
          {fileName}
        </span>
      )}
      {fileActions}
    </div>
    {history && <EditControls history={history} />}
    {!history && <AppearanceToggle />}
    <SettingsMenu />
    {actions}
    {exportMenu}
  </header>
);

export default AppHeader;
