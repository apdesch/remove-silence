import type { History } from "./createHistory";

const canRedo = <Snapshot>(history: History<Snapshot>) => {
  return history.future.length > 0;
};

export default canRedo;
