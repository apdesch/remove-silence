import { RotateCcw } from "lucide-react";

import type { FC, ReactNode } from "react";

import detectPlatform from "@/lib/shortcuts/detectPlatform";
import getComboLabelParts from "@/lib/shortcuts/getComboLabelParts";

import IconButton from "@/components/ui/IconButton";

import BindingButton from "./BindingButton";
import ComboKeys from "./ComboKeys";

type ShortcutRowProps = {
  name: string;
  combos: readonly string[];
  isChanged: boolean;
  recordingSlot: number | null;
  alert: ReactNode;
  onRecord: (slot: number) => void;
  onCancel: () => void;
  onReset: () => void;
};

const rowClassName = "flex min-h-10 items-center justify-between gap-4 py-1";

// Named with the key caps' own words (Ctrl O, ⌘ O), so voice control can
// say what's on screen.
const describeCombo = (combo: string) => {
  const platform = detectPlatform(navigator.userAgent);
  return getComboLabelParts(combo, platform).join(" ");
};

// One action: its keys (click one to record a replacement), "+" for a
// second key, "Not set" when it has none, and a reset when changed.
const ShortcutRow: FC<ShortcutRowProps> = ({
  name,
  combos,
  isChanged,
  recordingSlot,
  alert,
  onRecord,
  onCancel,
  onReset,
}) => {
  const slotButton = (slot: number, label: string, content: ReactNode) => (
    <BindingButton
      key={slot}
      label={label}
      isRecording={recordingSlot === slot}
      onRecord={() => onRecord(slot)}
      onCancel={onCancel}
    >
      {content}
    </BindingButton>
  );
  return (
    <li className="border-b border-border px-1 py-0.5 last:border-b-0">
      <div className={rowClassName}>
        <span className="text-sm text-foreground">
          {name}
          {isChanged && <span className="text-muted-foreground"> · changed</span>}
        </span>
        <span className="flex flex-wrap items-center justify-end gap-1">
          {combos.map((combo, slot) => {
            const keys = <ComboKeys combo={combo} />;
            const label = `${name}: ${describeCombo(combo)}`;
            return slotButton(slot, label, keys);
          })}
          {combos.length === 0 && slotButton(0, `Set ${name}`, "Not set")}
          {combos.length === 1 && slotButton(1, `Add a key for ${name}`, "+")}
          {isChanged && (
            <IconButton label={`Reset ${name}`} size="small" onClick={onReset}>
              <RotateCcw className="size-3.5" />
            </IconButton>
          )}
        </span>
      </div>
      {alert}
    </li>
  );
};

export default ShortcutRow;
