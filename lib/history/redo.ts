import type { History } from "./createHistory";

const redo = <Snapshot>(history: History<Snapshot>): History<Snapshot> => {
  const { past, present, future } = history;
  if (future.length === 0) return history;
  return {
    past: [...past, present],
    present: future[0] as Snapshot,
    future: future.slice(1),
  };
};

export default redo;
