import { describe, expect, it } from "vitest";

import sprintTiming from "../../scripts/sprintTiming";

const sprint = { startDate: "2026-12-07", duration: 7 };

describe("sprintTiming", () => {
  it("is upcoming before its first day", () => {
    expect(sprintTiming(sprint, "2026-12-06")).toBe("upcoming");
  });

  it("is current from its first day through its last", () => {
    expect(sprintTiming(sprint, "2026-12-07")).toBe("current");
    expect(sprintTiming(sprint, "2026-12-13")).toBe("current");
  });

  it("is past from the day after its last", () => {
    expect(sprintTiming(sprint, "2026-12-14")).toBe("past");
  });

  it("counts days across a month's end", () => {
    const late = { startDate: "2026-12-28", duration: 7 };
    expect(sprintTiming(late, "2027-01-03")).toBe("current");
    expect(sprintTiming(late, "2027-01-04")).toBe("past");
  });
});
