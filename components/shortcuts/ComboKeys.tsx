import { Fragment } from "react";

import type { FC } from "react";

import detectPlatform from "@/lib/shortcuts/detectPlatform";
import getComboLabelParts from "@/lib/shortcuts/getComboLabelParts";

type ComboKeysProps = { combo: string };

const keyClassName = "inline-flex h-6 min-w-6 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-xs text-foreground";

// A combo as key caps, with this platform's names (⌘ on a Mac, arrows as
// glyphs).
const ComboKeys: FC<ComboKeysProps> = ({ combo }) => {
  const platform = detectPlatform(navigator.userAgent);
  const parts = getComboLabelParts(combo, platform);
  return (
    <span className="inline-flex items-center gap-1" aria-label={parts.join(" ")}>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <kbd className={keyClassName} aria-hidden>
            {part}
          </kbd>
        </Fragment>
      ))}
    </span>
  );
};

export default ComboKeys;
