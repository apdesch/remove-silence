type Listeners = Readonly<{
  subscribe: (listener: () => void) => () => void;
  notify: () => void;
}>;

// The subscribe half of an external store, for useSyncExternalStore.
const createListeners = (): Listeners => {
  const listeners = new Set<() => void>();
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    notify: () => listeners.forEach((listener) => listener()),
  };
};

export default createListeners;
