type History<Snapshot> = Readonly<{
  past: readonly Snapshot[];
  present: Snapshot;
  future: readonly Snapshot[];
}>;

const createHistory = <Snapshot>(present: Snapshot): History<Snapshot> => {
  return { past: [], present, future: [] };
};

export type { History };
export default createHistory;
