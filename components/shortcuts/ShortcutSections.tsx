import type { FC } from "react";
import type { ActionId } from "@/lib/shortcuts/defaultKeymap";
import type { ShortcutSection } from "@/lib/shortcuts/shortcutCatalog";
import type { KeymapStore } from "./useKeymap";
import type { Recording } from "./useRecording";

import describeRecordedCheck from "@/lib/shortcuts/describeRecordedCheck";
import detectPlatform from "@/lib/shortcuts/detectPlatform";
import getComboLabelParts from "@/lib/shortcuts/getComboLabelParts";
import resetBinding from "@/lib/shortcuts/resetBinding";
import shortcutCatalog from "@/lib/shortcuts/shortcutCatalog";

import InlineAlert from "@/components/ui/InlineAlert";

import ShortcutRow from "./ShortcutRow";

const headingClassName = "px-1 pt-4 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase";

type ShortcutSectionsProps = {
  sections: readonly ShortcutSection[];
  store: KeymapStore;
  recorder: Recording;
  canRecord: boolean;
};

const nameOf = (action: ActionId) => {
  const all = shortcutCatalog.flatMap((section) => section.shortcuts);
  return all.find((shortcut) => shortcut.action === action)?.name ?? action;
};

const keyText = (combo: string) => {
  const platform = detectPlatform(navigator.userAgent);
  return getComboLabelParts(combo, platform).join("+");
};

// The editor's list: each area's actions with their keys, the row being
// recorded, and the choice a recorded key needs, under its row.
const ShortcutSections: FC<ShortcutSectionsProps> = ({
  sections,
  store,
  recorder,
  canRecord,
}) => {
  const { pending } = recorder;
  const alertFor = (action: ActionId) => {
    if (pending?.action !== action) return null;
    const holder = pending.check.kind === "taken" ? pending.check.holder : null;
    const wording = describeRecordedCheck(
      pending.check,
      keyText(pending.combo),
      holder ? nameOf(holder) : "",
    );
    return (
      <InlineAlert
        {...wording}
        onConfirm={recorder.confirm}
        onCancel={recorder.cancel}
      />
    );
  };
  return sections.map((section) => (
    <section key={section.group} aria-label={section.group}>
      <h3 className={headingClassName}>
        {section.group}
      </h3>
      <ul>
        {section.shortcuts.map(({ action, name }) => (
          <ShortcutRow
            key={action}
            name={name}
            combos={store.keymap[action]}
            isChanged={action in store.overrides}
            recordingSlot={
              recorder.recording?.action === action
                ? recorder.recording.slot
                : null
            }
            alert={alertFor(action)}
            onRecord={(slot) => canRecord && recorder.start({ action, slot })}
            onCancel={recorder.cancel}
            onReset={() => {
              store.saveOverrides(resetBinding(store.overrides, action));
            }}
          />
        ))}
      </ul>
    </section>
  ));
};

export default ShortcutSections;
