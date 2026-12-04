import { useState } from "react";

import type { FC } from "react";

type PresetNameFieldProps = {
  onSave: (name: string) => void;
  onCancel: () => void;
};

const inputClassName = "h-8 min-w-0 flex-1 rounded-md border border-border bg-background px-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";
const saveClassName = "h-8 rounded-md bg-primary px-3 text-sm text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50 pointer-coarse:h-11";
const cancelClassName = "h-8 rounded-md border border-border px-3 text-sm text-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none pointer-coarse:h-11";

// Naming a new preset: Enter saves, Esc cancels.
const PresetNameField: FC<PresetNameFieldProps> = ({ onSave, onCancel }) => {
  const [name, setName] = useState("");
  const isEmpty = name.trim().length === 0;
  return (
    <form
      className="flex min-w-0 gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isEmpty) onSave(name);
      }}
    >
      <input
        aria-label="Preset name"
        placeholder="Preset name"
        maxLength={40}
        autoFocus
        value={name}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") onCancel();
        }}
        className={inputClassName}
      />
      <button type="submit" disabled={isEmpty} className={saveClassName}>
        Save
      </button>
      <button type="button" onClick={onCancel} className={cancelClassName}>
        Cancel
      </button>
    </form>
  );
};

export default PresetNameField;
