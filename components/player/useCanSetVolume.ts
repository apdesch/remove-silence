import { useSyncExternalStore } from "react";

const subscribe = () => () => undefined;

// iPhone Safari reads a media element's volume back as 1 whatever is set,
// so a volume slider there would do nothing.
const readCanSetVolume = () => {
  const probe = document.createElement("audio");
  probe.volume = 0.5;
  return probe.volume === 0.5;
};

const useCanSetVolume = () => {
  return useSyncExternalStore(subscribe, readCanSetVolume, () => false);
};

export default useCanSetVolume;
