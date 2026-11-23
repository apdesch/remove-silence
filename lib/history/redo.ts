import type { History } from "./createHistory";

const redo = <Snapshot>(history: History<Snapshot>): History<Snapshot> => {
  const [next, ...later] = history.future;
  if (next === undefined) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: later,
  };
};

export default redo;
