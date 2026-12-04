import { useContext, useSyncExternalStore } from "react";

import TapeClockContext from "./TapeClockContext";

const noSubscription = () => () => undefined;

// Whether the tape (J) is playing, for things that act while playback
// moves, like the zoomed timeline following the playhead.
const useIsTapeRunning = () => {
  const clock = useContext(TapeClockContext);
  const subscribe = clock?.subscribe ?? noSubscription;
  const isRunning = () => (clock?.read() ?? null) !== null;
  return useSyncExternalStore(subscribe, isRunning, () => false);
};

export default useIsTapeRunning;
