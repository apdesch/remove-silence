// Both in seconds: until the clip on screen ends, and until the standby
// player reaches the next clip's first frame.
type Reading = Readonly<{ left: number; short: number }>;
type Handover = "wait" | "now" | "lost";

const longestOverrun = 0.25;
const farthestAhead = 0.75;

// Checked once per animation frame. The standby player takes over only
// from the next clip's first frame on, never before it, and at or after
// the end of this one. Lost when a seek or a stall has left the two too
// far apart to wait for.
const judgeHandover = ({ left, short }: Reading): Handover => {
  if (left < -longestOverrun || left > farthestAhead) return "lost";
  const isDue = left <= 0.006;
  return isDue && short <= 0 ? "now" : "wait";
};

export default judgeHandover;
