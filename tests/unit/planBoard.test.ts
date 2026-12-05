import { describe, expect, it } from "vitest";

import type { Card } from "../../scripts/planBoard";

import planBoard from "../../scripts/planBoard";

const card = (number: number, overrides: Partial<Card> = {}): Card => ({
  number,
  column: "Up next",
  priority: "P1",
  isClosed: false,
  hasBranch: false,
  hasOpenPullRequest: false,
  sprint: null,
  ...overrides,
});

describe("planBoard columns", () => {
  it("sends In progress with no branch back to Up next", () => {
    const plan = planBoard([card(1, { column: "In progress" })]);
    expect(plan.moves).toEqual([
      { number: 1, from: "In progress", to: "Up next" },
    ]);
  });

  it("sends In review with no pull request back to its branch's column", () => {
    const plan = planBoard([card(2, { column: "In review", hasBranch: true })]);
    expect(plan.moves).toEqual([
      { number: 2, from: "In review", to: "In progress" },
    ]);
  });

  it("sends an open issue in Done back to where its work is", () => {
    const plan = planBoard([
      card(3, { column: "Done", hasOpenPullRequest: true, hasBranch: true }),
      card(4, { column: "Done" }),
    ]);
    expect(plan.moves).toEqual([
      { number: 3, from: "Done", to: "In review" },
      { number: 4, from: "Done", to: "Up next" },
    ]);
  });

  it("moves closed issues to Done and branches forward", () => {
    const plan = planBoard([
      card(5, { column: "In review", isClosed: true }),
      card(6, { column: "Ready", hasBranch: true }),
    ]);
    expect(plan.moves).toEqual([
      { number: 5, from: "In review", to: "Done" },
      { number: 6, from: "Ready", to: "In progress" },
    ]);
  });

  it("leaves cards a person placed and the work agrees with", () => {
    const plan = planBoard([
      card(7, { column: "Backlog" }),
      card(8, { column: "Ready" }),
      card(9, { column: "In progress", hasBranch: true }),
      card(10, { column: "Done", isClosed: true }),
    ]);
    expect(plan.moves).toEqual([]);
  });
});

describe("planBoard priorities", () => {
  it("makes the top of Up next P0", () => {
    const plan = planBoard([card(11, { priority: "P2" }), card(12)]);
    expect(plan.relabels).toEqual([{ number: 11, from: "P2", to: "P0" }]);
  });

  it("raises a card above more urgent ones to their priority", () => {
    const plan = planBoard([
      card(13, { priority: "P0" }),
      card(14, { priority: "P3" }),
      card(15, { priority: "P1" }),
      card(16, { priority: null }),
    ]);
    expect(plan.relabels).toEqual([
      { number: 14, from: "P3", to: "P1" },
      { number: 16, from: null, to: "P3" },
    ]);
  });

  it("sorts Ready by priority, keeping the order within one", () => {
    const plan = planBoard([
      card(17, { column: "Ready", priority: "P2" }),
      card(18, { column: "Ready", priority: "P1" }),
      card(19, { column: "Ready", priority: null }),
      card(20, { column: "Ready", priority: "P1" }),
    ]);
    expect(plan.readyOrder).toEqual([18, 20, 17, 19]);
  });

  it("queues In progress, then Up next from the top", () => {
    const plan = planBoard([
      card(21),
      card(22, { column: "In progress", hasBranch: true }),
      card(23, { priority: "P0" }),
    ]);
    expect(plan.queue).toEqual([22, 21, 23]);
  });
});

describe("planBoard sprints", () => {
  it("moves the current sprint's open work into Up next", () => {
    const plan = planBoard([
      card(1, { column: "Ready", sprint: "current" }),
      card(2, { column: "Backlog", sprint: "current" }),
      card(3, { column: "Ready", sprint: "upcoming" }),
    ]);
    expect(plan.moves).toEqual([
      { number: 1, from: "Ready", to: "Up next" },
      { number: 2, from: "Backlog", to: "Up next" },
    ]);
  });

  it("lets a sprint's work keep its branch's column", () => {
    const plan = planBoard([
      card(4, { column: "In progress", hasBranch: true, sprint: "current" }),
    ]);
    expect(plan.moves).toEqual([]);
  });

  it("reports open work from an earlier sprint as carried over", () => {
    const plan = planBoard([
      card(5, { sprint: "past" }),
      card(6, { sprint: "past", isClosed: true, column: "Done" }),
    ]);
    expect(plan.carriedOver).toEqual([5]);
  });

  it("counts the current sprint's closed issues against planned ones", () => {
    const plan = planBoard([
      card(7, { sprint: "current", isClosed: true, column: "Done" }),
      card(8, { sprint: "current" }),
      card(9, { sprint: "past", isClosed: true, column: "Done" }),
    ]);
    expect(plan.sprint).toEqual({ done: 1, planned: 2 });
  });
});
