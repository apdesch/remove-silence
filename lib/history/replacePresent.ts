import type { History } from "./createHistory";

// Updates the present without adding an undo step, for changes that belong
// to the step already there (one slider gesture, a detection result).
const replacePresent = <Snapshot>(
  history: History<Snapshot>,
  next: Snapshot,
): History<Snapshot> => {
  return { ...history, present: next };
};

export default replacePresent;
