import { describe, expect, it } from "vitest";

import buildThemeScript from "@/lib/theme/buildThemeScript";
import parseAppearance from "@/lib/theme/parseAppearance";
import parseThemeId from "@/lib/theme/parseThemeId";

type FakeRoot = { dataset: Record<string, string>; classes: Set<string> };

const runScript = (stored: Record<string, string>, storageThrows = false) => {
  const root: FakeRoot = {
    dataset: {},
    classes: new Set(),
  };
  const localStorage = {
    getItem: (key: string) => {
      if (storageThrows) throw new Error("storage blocked");
      return stored[key] ?? null;
    },
  };
  const documentElement = {
    dataset: root.dataset,
    classList: {
      toggle: (name: string, isOn: boolean) => {
        if (isOn) root.classes.add(name);
        else root.classes.delete(name);
      },
    },
  };
  const script = new Function("localStorage", "document", buildThemeScript());
  script(localStorage, { documentElement });
  return root;
};

describe("parseAppearance and parseThemeId", () => {
  it("accept known values", () => {
    expect(parseAppearance("dark")).toBe("dark");
    expect(parseThemeId("everforest")).toBe("everforest");
  });

  it("fall back for anything else", () => {
    expect(parseAppearance("sepia")).toBe("system");
    expect(parseAppearance(undefined)).toBe("system");
    expect(parseThemeId("<script>")).toBe("default");
  });
});

describe("buildThemeScript", () => {
  it("applies the saved theme and appearance before paint", () => {
    const root = runScript({
      "remove-silence.theme": "nord",
      "remove-silence.appearance": "dark",
    });
    expect(root.dataset).toEqual({ theme: "nord", appearance: "dark" });
    expect([...root.classes]).toEqual(["dark"]);
  });

  it("uses the defaults when nothing is saved", () => {
    const root = runScript({});
    expect(root.dataset.theme).toBe("default");
    expect(root.dataset.appearance).toBe("system");
    expect(root.classes.size).toBe(0);
  });

  it("ignores saved values it doesn't recognize", () => {
    const root = runScript({ "remove-silence.theme": "unknown" });
    expect(root.dataset.theme).toBe("default");
  });

  it("still works when storage is blocked", () => {
    const root = runScript({}, true);
    expect(root.dataset.theme).toBe("default");
  });
});
