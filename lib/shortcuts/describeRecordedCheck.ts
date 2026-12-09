import type { RecordedCheck } from "./checkRecordedCombo";

type CheckWording = Readonly<{
  message: string;
  confirmLabel: string | null;
}>;

type WordingKey = "free" | "taken" | "warn" | "builtIn" | "browser";

const toWordingKey = (check: RecordedCheck): WordingKey => {
  if (check.kind !== "reserved") return check.kind;
  return check.isBuiltIn ? "builtIn" : "browser";
};

const wordingsFor = (
  keyLabel: string,
  holderName: string,
): Readonly<Record<WordingKey, CheckWording>> => ({
  free: { message: "", confirmLabel: null },
  taken: {
    message: `${keyLabel} is already used by “${holderName}”.`,
    confirmLabel: "Replace",
  },
  warn: {
    message: `${keyLabel} is also a browser shortcut. Use it anyway?`,
    confirmLabel: "Use anyway",
  },
  builtIn: { message: `${keyLabel} is built in.`, confirmLabel: null },
  browser: {
    message: `The browser keeps ${keyLabel} for itself.`,
    confirmLabel: null,
  },
});

// What the editor says about a recorded key that needs a choice. keyLabel
// is the key as shown (⌘ on a Mac); holderName names the action holding it.
const describeRecordedCheck = (
  check: RecordedCheck,
  keyLabel: string,
  holderName: string,
): CheckWording => {
  return wordingsFor(keyLabel, holderName)[toWordingKey(check)];
};

export default describeRecordedCheck;
