type History<Snapshot> = Readonly<{
  past: readonly Snapshot[];
  present: Snapshot;
  future: readonly Snapshot[];
}>;

const HISTORY_LIMIT = 200;

const createHistory = <Snapshot>(present: Snapshot): History<Snapshot> => {
  return {
    past: [],
    present,
    future: []
  };
};

const commit = <Snapshot>(
  history: History<Snapshot>,
  next: Snapshot,
  limit = HISTORY_LIMIT
): History<Snapshot> => {
  if (next === history.present) return history;
  return {
    past: [...history.past, history.present].slice(-limit),
    present: next,
    future: []
  };
};

const undo = <Snapshot>(history: History<Snapshot>): History<Snapshot> => {
  const { past, present, future } = history;
  if (past.length === 0) return history;
  return {
    past: past.slice(0, -1),
    present: past[past.length - 1] as Snapshot,
    future: [present, ...future]
  };
};

const redo = <Snapshot>(history: History<Snapshot>): History<Snapshot> => {
  const { past, present, future } = history;
  if (future.length === 0) return history;
  return {
    past: [...past, present],
    present: future[0] as Snapshot,
    future: future.slice(1)
  };
};

const canUndo = <Snapshot>(history: History<Snapshot>) => {
  return history.past.length > 0;
};

const canRedo = <Snapshot>(history: History<Snapshot>) => {
  return history.future.length > 0;
};

export { canRedo, canUndo, commit, createHistory, redo, undo };
