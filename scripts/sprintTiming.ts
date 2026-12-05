type SprintDates = Readonly<{ startDate: string; duration: number }>;
type SprintTiming = "past" | "current" | "upcoming";

const dayInMilliseconds = 24 * 60 * 60 * 1000;

const dayNumber = (date: string) => {
  return Date.parse(`${date}T00:00:00Z`) / dayInMilliseconds;
};

// Whole days, so a sprint covers its start date through its last day,
// whatever the time of day.
const sprintTiming = (sprint: SprintDates, today: string): SprintTiming => {
  const start = dayNumber(sprint.startDate);
  const day = dayNumber(today);
  if (day < start) return "upcoming";
  return day < start + sprint.duration ? "current" : "past";
};

export type { SprintDates, SprintTiming };
export default sprintTiming;
