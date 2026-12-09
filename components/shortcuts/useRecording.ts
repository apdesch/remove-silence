import { useEffect, useEffectEvent, useState } from "react";

import type { BindingChange } from "@/lib/shortcuts/changeBinding";
import type { RecordedCheck } from "@/lib/shortcuts/checkRecordedCombo";
import type { RecordedKey } from "@/lib/shortcuts/decideRecordedKey";
import type { ActionId } from "@/lib/shortcuts/defaultKeymap";
import type { Keymap } from "@/lib/shortcuts/resolveKeymap";
import type { KeymapStore } from "./useKeymap";

import changeBinding from "@/lib/shortcuts/changeBinding";
import decideRecordedKey from "@/lib/shortcuts/decideRecordedKey";

type Slot = Readonly<{ action: ActionId; slot: number }>;

type Pending = Readonly<{
  action: ActionId;
  slot: number;
  combo: string;
  check: RecordedCheck;
}>;

type Recording = Readonly<{
  recording: Slot | null;
  pending: Pending | null;
  start: (slot: Slot) => void;
  cancel: () => void;
  confirm: () => void;
}>;

type OnKey = (key: RecordedKey, slot: Slot) => void;

// While a slot records, every key goes to the recorder (captured before
// anything else sees it, Tab included).
const useRecordingKeys = (slot: Slot | null, keymap: Keymap, onKey: OnKey) => {
  const handle = useEffectEvent(onKey);
  useEffect(() => {
    if (!slot) return;
    const listen = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      const key = decideRecordedKey(event, keymap, slot.action);
      if (key) handle(key, slot);
    };
    window.addEventListener("keydown", listen, true);
    return () => window.removeEventListener("keydown", listen, true);
  }, [slot, keymap]);
};

type Stage = Readonly<{ recording: Slot | null; pending: Pending | null }>;

const idle: Stage = { recording: null, pending: null };

const saveChange = (store: KeymapStore, change: BindingChange) => {
  store.saveOverrides(changeBinding(store.keymap, store.overrides, change));
};

// Recording a new shortcut (DESIGN_SPEC §12): a free combo saves at once;
// a taken, browser-reserved or risky one waits as pending for Replace,
// Assign anyway or Cancel.
const useRecording = (store: KeymapStore): Recording => {
  const [stage, setStage] = useState<Stage>(idle);
  const save = (slot: Slot, combo: string | null) => {
    saveChange(store, { ...slot, combo });
    setStage(idle);
  };
  useRecordingKeys(stage.recording, store.keymap, (key, slot) => {
    if (key.type === "cancel") return setStage(idle);
    if (key.type === "save") return save(slot, key.combo);
    const pending = { ...slot, combo: key.combo, check: key.check };
    setStage({ recording: null, pending });
  });
  const { pending } = stage;
  return {
    ...stage,
    start: (slot) => setStage({ recording: slot, pending: null }),
    cancel: () => setStage(idle),
    confirm: () => pending && save(pending, pending.combo),
  };
};

export type { Recording };
export default useRecording;
