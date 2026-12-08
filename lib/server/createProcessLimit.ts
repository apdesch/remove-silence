type Release = () => void;

type ProcessLimit = Readonly<{
  acquire: () => Promise<Release>;
}>;

// At most max at once; the rest wait in order. Each release frees one slot
// however often it's called, so an error and a close can both call it.
const createProcessLimit = (max: number): ProcessLimit => {
  const slots = { used: 0 };
  const waiting: Release[] = [];
  const freeSlot = () => {
    const next = waiting.shift();
    if (next) return next();
    slots.used -= 1;
  };
  const makeRelease = (): Release => {
    const released = { done: false };
    return () => {
      if (released.done) return;
      released.done = true;
      freeSlot();
    };
  };
  const acquire = () => {
    if (slots.used < max) {
      slots.used += 1;
      return Promise.resolve(makeRelease());
    }
    return new Promise<Release>((resolve) => {
      waiting.push(() => resolve(makeRelease()));
    });
  };
  return { acquire };
};

export type { ProcessLimit };
export default createProcessLimit;
