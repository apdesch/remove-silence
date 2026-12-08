import { describe, expect, it } from "vitest";

import findSprint from "../../scripts/findSprint";

const sprint = (title: string, startDate: string) => {
  return {
    id: title,
    title,
    startDate,
    duration: 7,
  };
};

const sprints = [
  sprint("Sprint 9", "2026-12-21"),
  sprint("Sprint 7", "2026-12-07"),
  sprint("Sprint 8", "2026-12-14"),
];

describe("findSprint", () => {
  it("finds the running sprint", () => {
    const found = findSprint(sprints, "current", "2026-12-15");
    expect(found?.title).toBe("Sprint 8");
  });

  it("finds the next sprint to start, not a later one", () => {
    const found = findSprint(sprints, "upcoming", "2026-12-05");
    expect(found?.title).toBe("Sprint 7");
  });

  it("finds nothing when no sprint has that timing", () => {
    expect(findSprint(sprints, "current", "2026-12-05")).toBeNull();
  });
});
