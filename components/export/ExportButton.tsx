import { Download } from "lucide-react";

import type { ComponentProps, FC } from "react";

const buttonClassName = "inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11 pointer-coarse:min-w-11 disabled:pointer-events-none disabled:opacity-50";

// The header's Export button before any export (an icon on phones): the
// trigger of both the Export menu and the phone's Export sheet.
const ExportButton: FC<ComponentProps<"button">> = (props) => (
  <button type="button" className={buttonClassName} {...props}>
    <Download className="size-4" aria-hidden />
    <span className="max-sm:sr-only">Export</span>
  </button>
);

export default ExportButton;
