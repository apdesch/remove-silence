import type { History } from "./createHistory";

const canUndo = <Snapshot>(history: History<Snapshot>) => {
  return history.past.length > 0;
};

export default canUndo;
