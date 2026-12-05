import type { Sprint } from "./readBoard.ts";
import type { SprintTiming } from "./sprintTiming.ts";

import sprintTiming from "./sprintTiming.ts";

// The earliest sprint with this timing: the running one, or the next to
// start.
const findSprint = (
  sprints: readonly Sprint[],
  timing: SprintTiming,
  today: string,
) => {
  return sprints
    .filter((sprint) => sprintTiming(sprint, today) === timing)
    .toSorted((first, second) => {
      return first.startDate.localeCompare(second.startDate);
    })
    .at(0) ?? null;
};

export default findSprint;
