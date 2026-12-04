import type { BoardPlan } from "./planBoard.ts";
import type { Board } from "./readBoard.ts";

import planBoard from "./planBoard.ts";
import readBoard from "./readBoard.ts";
import runGh from "./runGh.ts";

const positionMutation = `mutation($project: ID!, $item: ID!, $after: ID) {
  updateProjectV2ItemPosition(
    input: { projectId: $project, itemId: $item, afterId: $after }
  ) { clientMutationId }
}`;

const itemIdOf = (board: Board, number: number) => {
  const found = board.items.find((item) => item.card.number === number);
  if (!found) throw new Error(`#${number} isn't on the board.`);
  return found.itemId;
};

const applyMoves = (board: Board, plan: BoardPlan) => {
  for (const move of plan.moves) {
    const option = board.options.find((choice) => choice.name === move.to);
    if (!option) throw new Error(`The board has no "${move.to}" column.`);
    runGh([
      "project", "item-edit",
      "--project-id", board.projectId,
      "--id", itemIdOf(board, move.number),
      "--field-id", board.statusFieldId,
      "--single-select-option-id", option.id,
    ]);
  }
};

const applyRelabels = (plan: BoardPlan) => {
  for (const relabel of plan.relabels) {
    const remove = relabel.from ? ["--remove-label", relabel.from] : [];
    runGh([
      "issue", "edit", String(relabel.number),
      "--add-label", relabel.to,
      ...remove,
    ]);
  }
};

const placeAfter = (board: Board, numbers: readonly [number, number?]) => {
  const [number, previous] = numbers;
  const after = previous === undefined ? [] : [
    "-f", `after=${itemIdOf(board, previous)}`,
  ];
  runGh([
    "api", "graphql",
    "-f", `query=${positionMutation}`,
    "-f", `project=${board.projectId}`,
    "-f", `item=${itemIdOf(board, number)}`,
    ...after,
  ]);
};

const readyNow = (board: Board) => {
  return board.items
    .filter((item) => item.card.column === "Ready")
    .map((item) => item.card.number);
};

const applyReadyOrder = (board: Board, plan: BoardPlan) => {
  if (plan.readyOrder.join() === readyNow(board).join()) return false;
  plan.readyOrder.forEach((number, index) => {
    placeAfter(board, [number, plan.readyOrder[index - 1]]);
  });
  return true;
};

const describeQueue = (board: Board, plan: BoardPlan) => {
  return plan.queue.map((number, index) => {
    const item = board.items.find((entry) => entry.card.number === number);
    const marker = index === 0 ? "→" : " ";
    return `${marker} #${number} ${item?.title ?? ""}`;
  });
};

const report = (plan: BoardPlan, lines: readonly string[]) => {
  const changes = [
    ...plan.moves.map((move) => {
      return `#${move.number} was in ${move.from}: moved to ${move.to}`;
    }),
    ...plan.relabels.map((relabel) => {
      return `#${relabel.number} in Up next: ${relabel.from ?? "no priority"}`
        + ` → ${relabel.to}`;
    }),
  ];
  console.log(changes.length > 0 ? changes.join("\n") : "The board matches.");
  console.log(`\nQueue (in progress, then up next):\n${lines.join("\n")}`);
};

const syncBoard = (isDryRun: boolean) => {
  const board = readBoard();
  const plan = planBoard(board.items.map((item) => item.card));
  if (!isDryRun) {
    applyMoves(board, plan);
    applyRelabels(plan);
    if (applyReadyOrder(board, plan)) console.log("Ready sorted by priority.");
  }
  report(plan, describeQueue(board, plan));
};

if (import.meta.main) syncBoard(process.argv.includes("--dry-run"));
