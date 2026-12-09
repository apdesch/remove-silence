import type { SprintTiming } from "./sprintTiming.ts";

type Card = Readonly<{
  number: number;
  column: string;
  priority: string | null;
  isClosed: boolean;
  hasBranch: boolean;
  hasOpenPullRequest: boolean;
  sprint: SprintTiming | null;
}>;

type Move = Readonly<{ number: number; from: string; to: string }>;
type Relabel = Readonly<{ number: number; from: string | null; to: string }>;
type SprintProgress = Readonly<{ done: number; planned: number }>;

type BoardPlan = Readonly<{
  moves: readonly Move[];
  relabels: readonly Relabel[];
  readyOrder: readonly number[];
  queue: readonly number[];
  carriedOver: readonly number[];
  sprint: SprintProgress;
}>;

const workColumns = ["In progress", "In review", "Done"];
const priorities = ["P0", "P1", "P2", "P3"];

const rankOf = (priority: string | null) => {
  const rank = priorities.indexOf(priority ?? "P3");
  return rank === -1 ? 3 : rank;
};

// The column a card's issue earns from its real state: the current
// sprint's work waits in Up next. A card neither places keeps the column a
// person chose.
const columnFor = (card: Card) => {
  if (card.isClosed) return "Done";
  if (card.hasOpenPullRequest) return "In review";
  if (card.hasBranch) return "In progress";
  if (workColumns.includes(card.column)) return "Up next";
  if (card.sprint === "current") return "Up next";
  return card.column;
};

const findMoves = (cards: readonly Card[]) => {
  return cards.flatMap((card) => {
    const to = columnFor(card);
    if (to === card.column) return [];
    return [{ number: card.number, from: card.column, to }];
  });
};

// Up next is read top to bottom: a card is at least as urgent as every card
// below it, and the top card is always P0.
const findRelabels = (upNext: readonly Card[]) => {
  const ranks = upNext.map((card) => rankOf(card.priority));
  const raised = ranks.map((_, index) => Math.min(...ranks.slice(index)));
  return upNext.flatMap((card, index) => {
    const rank = index === 0 ? 0 : raised[index] ?? 3;
    const to = priorities[rank] ?? "P3";
    if (to === card.priority) return [];
    return [{ number: card.number, from: card.priority, to }];
  });
};

const sortByPriority = (cards: readonly Card[]) => {
  return cards
    .map((card, index) => ({ card, index }))
    .toSorted((first, second) => {
      const byRank = rankOf(first.card.priority) - rankOf(second.card.priority);
      return byRank === 0 ? first.index - second.index : byRank;
    })
    .map(({ card }) => card.number);
};

// Open work from an earlier sprint, for the next planning to carry over or
// drop, and how much of this sprint is done.
const reviewSprints = (cards: readonly Card[]) => {
  const open = cards.filter((card) => !card.isClosed);
  const planned = cards.filter((card) => card.sprint === "current");
  return {
    carriedOver: open
      .filter((card) => card.sprint === "past")
      .map((card) => card.number),
    sprint: {
      done: planned.filter((card) => card.isClosed).length,
      planned: planned.length,
    },
  };
};

const planBoard = (cards: readonly Card[]): BoardPlan => {
  const moves = findMoves(cards);
  const placed = cards.map((card) => ({ ...card, column: columnFor(card) }));
  const inColumn = (column: string) => {
    return placed.filter((card) => card.column === column);
  };
  const upNext = inColumn("Up next");
  return {
    moves,
    relabels: findRelabels(upNext),
    readyOrder: sortByPriority(inColumn("Ready")),
    queue: [...inColumn("In progress"), ...upNext].map((card) => card.number),
    ...reviewSprints(cards),
  };
};

export type { BoardPlan, Card };
export default planBoard;
