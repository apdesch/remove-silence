import type { FC } from "react";
import ComboKeys from "./ComboKeys";

type ShortcutRowProps = { name: string; combos: readonly string[] };

const rowClassName = "flex min-h-10 items-center justify-between gap-4 border-b border-border px-1 py-1.5 last:border-b-0";

const ShortcutRow: FC<ShortcutRowProps> = ({ name, combos }) => (
  <li className={rowClassName}>
    <span className="text-sm text-foreground">{name}</span>
    <span className="flex flex-wrap items-center justify-end gap-2">
      {combos.length === 0 && (
        <span className="text-sm text-muted-foreground">Not set</span>
      )}
      {combos.map((combo) => (
        <ComboKeys key={combo} combo={combo} />
      ))}
    </span>
  </li>
);

export default ShortcutRow;
