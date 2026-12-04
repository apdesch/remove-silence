import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import createStoredText from "@/components/storage/createStoredText";

const createStorage = (isBlocked = false) => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => {
      if (isBlocked) throw new Error("blocked");
      return items.get(key) ?? null;
    },
    setItem: (key: string, value: string) => {
      if (isBlocked) throw new Error("blocked");
      items.set(key, value);
    },
  };
};

describe("createStoredText", () => {
  beforeEach(() => {
    vi.stubGlobal("window", new EventTarget());
    vi.stubGlobal("localStorage", createStorage());
  });

  afterEach(() => vi.unstubAllGlobals());

  it("reads null until something is saved, then the saved text", () => {
    const stored = createStoredText("settings");
    expect(stored.read()).toBeNull();
    stored.write("{\"loop\":true}");
    expect(stored.read()).toBe("{\"loop\":true}");
  });

  it("tells subscribers about its own writes and other tabs' changes", () => {
    const stored = createStoredText("settings");
    const onChange = vi.fn();
    const unsubscribe = stored.subscribe(onChange);
    stored.write("a");
    window.dispatchEvent(new Event("storage"));
    expect(onChange).toHaveBeenCalledTimes(2);
    unsubscribe();
    stored.write("b");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("keeps separate keys apart", () => {
    const first = createStoredText("first");
    const second = createStoredText("second");
    const onSecond = vi.fn();
    second.subscribe(onSecond);
    first.write("one");
    expect(second.read()).toBeNull();
    expect(onSecond).not.toHaveBeenCalled();
  });

  it("holds the last write in memory when storage is blocked", () => {
    vi.stubGlobal("localStorage", createStorage(true));
    const stored = createStoredText("settings");
    expect(stored.read()).toBeNull();
    stored.write("kept for this visit");
    expect(stored.read()).toBe("kept for this visit");
  });
});
