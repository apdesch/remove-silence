import { describe, expect, it } from "vitest";

import canRedo from "@/lib/history/canRedo";
import canUndo from "@/lib/history/canUndo";
import commit from "@/lib/history/commit";
import createHistory from "@/lib/history/createHistory";
import redo from "@/lib/history/redo";
import undo from "@/lib/history/undo";

const commitAll = (values: readonly number[]) => {
  return values.reduce((history, value) => {
    return commit(history, value);
  }, createHistory(0));
};

describe("history", () => {
  it("starts with nothing to undo or redo", () => {
    const history = createHistory("start");
    expect(canUndo(history)).toBe(false);
    expect(canRedo(history)).toBe(false);
  });

  it("undoes and redoes in order", () => {
    const history = commitAll([1, 2, 3]);
    const undoneTwice = undo(undo(history));
    expect(undoneTwice.present).toBe(1);
    expect(redo(undoneTwice).present).toBe(2);
    expect(redo(redo(undoneTwice))).toEqual(history);
  });

  it("drops the redo stack on a new commit", () => {
    const branched = commit(undo(commitAll([1, 2])), 5);
    expect(branched.present).toBe(5);
    expect(canRedo(branched)).toBe(false);
    expect(undo(branched).present).toBe(1);
  });

  it("ignores commits that change nothing", () => {
    const history = commitAll([1]);
    expect(commit(history, 1)).toBe(history);
  });

  it("returns the same history when there is nothing to undo or redo", () => {
    const history = createHistory("start");
    expect(undo(history)).toBe(history);
    expect(redo(history)).toBe(history);
  });

  it("keeps only the most recent snapshots", () => {
    const history = [1, 2, 3, 4].reduce((current, value) => {
      return commit(current, value, 2);
    }, createHistory(0));
    expect(history.past).toEqual([2, 3]);
    expect(undo(undo(undo(history))).present).toBe(2);
  });

  it("never changes the history it was given", () => {
    const history = commitAll([1, 2]);
    const snapshot = structuredClone(history);
    undo(history);
    commit(history, 9);
    expect(history).toEqual(snapshot);
  });
});
