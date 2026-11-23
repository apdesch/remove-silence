import type { History } from "./createHistory";

const historyLimit = 200;

const commit = <Snapshot>(
  history: History<Snapshot>,
  next: Snapshot,
  limit = historyLimit,
): History<Snapshot> => {
  if (next === history.present) return history;
  return {
    past: [...history.past, history.present].slice(-limit),
    present: next,
    future: [],
  };
};

export default commit;
