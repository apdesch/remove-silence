import type { History } from "./createHistory";

const undo = <Snapshot>(history: History<Snapshot>): History<Snapshot> => {
  const { past, present, future } = history;
  if (past.length === 0) return history;
  return {
    past: past.slice(0, -1),
    present: past[past.length - 1] as Snapshot,
    future: [present, ...future],
  };
};

export default undo;
