import { Download, Redo2, Undo2 } from "lucide-react";
import SettingsMenu from "@/components/settings/SettingsMenu";
import { IconButton } from "@/components/ui/iconButton";
import AppearanceToggle from "./AppearanceToggle";

const EXPORT_CLASSES = [
  "inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3",
  "text-sm font-medium text-primary-foreground disabled:opacity-50",
  "pointer-coarse:h-11"
].join(" ");

type FileNameProps = Readonly<{ fileName: string | null }>;

const FileTitle = ({ fileName }: FileNameProps) => (
  <div className="mr-auto flex min-w-0 items-baseline gap-2">
    <h1 className="shrink-0 text-sm font-semibold">Remove Silence</h1>
    <span className="truncate text-sm text-muted-foreground">
      {fileName ?? "No file open"}
    </span>
  </div>
);

const ExportButton = () => (
  <button type="button" className={EXPORT_CLASSES} disabled>
    <Download className="size-4" aria-hidden />
    <span className="max-sm:sr-only">Export</span>
  </button>
);

const AppHeader = ({ fileName }: FileNameProps) => (
  <header className="flex items-center gap-1 border-b border-border px-3 py-2">
    <FileTitle fileName={fileName} />
    <IconButton label="Undo" disabled>
      <Undo2 className="size-4" />
    </IconButton>
    <IconButton label="Redo" disabled>
      <Redo2 className="size-4" />
    </IconButton>
    <AppearanceToggle />
    <SettingsMenu />
    <ExportButton />
  </header>
);

export default AppHeader;
