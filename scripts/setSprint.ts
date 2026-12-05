import type { Board } from "./readBoard.ts";

import findSprint from "./findSprint.ts";
import readBoard from "./readBoard.ts";
import runGh from "./runGh.ts";

const usage = "Usage: pnpm sprint <issue>… [--next]";

// The running sprint, or with --next the one after it, for planning before
// a week starts.
const chooseSprint = (board: Board, isNext: boolean) => {
  const sprints = board.sprintField?.sprints ?? [];
  const today = new Date().toLocaleDateString("en-CA");
  const sprint = findSprint(sprints, isNext ? "upcoming" : "current", today);
  if (sprint) return sprint;
  const missing = isNext ? "no next sprint: add one in the Sprint field"
    : "no running sprint: plan with --next";
  throw new Error(`The board has ${missing}.`);
};

const setSprint = (args: readonly string[]) => {
  const issues = args.filter((arg) => arg !== "--next");
  if (issues.length === 0 || !issues.every((arg) => /^\d+$/.test(arg))) {
    console.error(usage);
    return 1;
  }
  const board = readBoard();
  const sprint = chooseSprint(board, args.includes("--next"));
  for (const issue of issues) {
    const number = Number(issue);
    const item = board.items.find((entry) => entry.card.number === number);
    if (!item) throw new Error(`#${issue} isn't on the board; pnpm card it.`);
    runGh([
      "project", "item-edit",
      "--project-id", board.projectId,
      "--id", item.itemId,
      "--field-id", board.sprintField?.id ?? "",
      "--iteration-id", sprint.id,
    ]);
    console.log(`#${issue} → ${sprint.title}`);
  }
  return 0;
};

if (import.meta.main) process.exitCode = setSprint(process.argv.slice(2));
