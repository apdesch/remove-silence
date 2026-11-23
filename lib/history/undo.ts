import type { History } from "./createHistory";

const undo = <Snapshot>(history: History<Snapshot>): History<Snapshot> => {
  const previous = history.past.at(-1);
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
};

export default undo;
