type SharedAudio = Readonly<{
  context: AudioContext;
  workletReady: Promise<void>;
}>;

const sharedKey = Symbol.for("remove-silence.audioContext");
// Built by `pnpm worklet` (scripts/buildWorklet.ts) from workers/.
const workletUrl = "/worklets/tape.js";

// Browsers offer AudioWorklet only on secure pages (HTTPS or localhost):
// on plain http over the LAN it's missing, so the tapes stay silent
// instead of throwing.
const loadWorklet = (context: AudioContext) => {
  const worklet: unknown = Reflect.get(context, "audioWorklet");
  const hasWorklet = worklet instanceof AudioWorklet;
  if (!hasWorklet) return Promise.reject(new Error("No AudioWorklet here"));
  return worklet.addModule(workletUrl);
};

const isSharedAudio = (value: unknown): value is SharedAudio => {
  return typeof value === "object" && value !== null && "context" in value;
};

// One audio context for the whole page, shared by every tape. iOS Safari
// lets a context start only inside a finished tap, so it has to exist
// before the first scrub and be unlocked once (useAudioUnlock). The tape
// worklet loads into it once: loading it again for a second tape would
// register the "tape" processor twice, which throws. Kept on globalThis
// so module reloads can't make a second, locked context.
const readAudioContext = () => {
  const existing: unknown = Reflect.get(globalThis, sharedKey);
  if (isSharedAudio(existing)) return existing;
  const context = new AudioContext();
  const workletReady = loadWorklet(context);
  // Each tape awaits this itself; this keeps a refusal from also being
  // reported as unhandled.
  workletReady.catch(() => undefined);
  const shared: SharedAudio = { context, workletReady };
  Reflect.set(globalThis, sharedKey, shared);
  return shared;
};

export default readAudioContext;
