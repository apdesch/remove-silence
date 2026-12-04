import { useEffect } from "react";

import readAudioContext from "./readAudioContext";

const events = ["touchend", "click", "keydown"];

// Safari's Audio Session API: "playback" plays through silent mode, as a
// video would, instead of being muted with ringtones.
const playThroughSilentMode = () => {
  const session: unknown = Reflect.get(navigator, "audioSession");
  const isSession = typeof session === "object" && session !== null;
  if (isSession) Reflect.set(session, "type", "playback");
};

// iOS starts audio only when resume() runs inside a finished tap, and
// counts touchend but not pointerdown, where a scrub begins. So the first
// tap, click or key anywhere (choosing a file counts) resumes the shared
// context, and a one-sample silent sound keeps it unlocked.
const unlock = () => {
  const { context } = readAudioContext();
  playThroughSilentMode();
  void context.resume();
  const silence = context.createBufferSource();
  silence.buffer = context.createBuffer(1, 1, context.sampleRate);
  silence.connect(context.destination);
  silence.start();
};

const listen = (onFirst: () => void) => {
  for (const name of events) document.addEventListener(name, onFirst, true);
};

const stopListening = (onFirst: () => void) => {
  for (const name of events) document.removeEventListener(name, onFirst, true);
};

const useAudioUnlock = () => {
  useEffect(() => {
    const handleFirst = () => {
      unlock();
      stopListening(handleFirst);
    };
    listen(handleFirst);
    return () => stopListening(handleFirst);
  }, []);
};

export default useAudioUnlock;
