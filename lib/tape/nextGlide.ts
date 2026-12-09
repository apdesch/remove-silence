import glidePosition from "./glidePosition";

// The scrub's target, gliding from where it was toward the pointer's new
// place over `length` seconds; `age` counts the seconds since that move.
type ScrubGlide = Readonly<{
  from: number;
  to: number;
  length: number;
  age: number;
}>;

// A slow hand moves the pointer a pixel at a time, so the target glides
// to each new place over the time the last move took (the hand's own
// pace), rather than jumping there and leaving the tape to dash and stop.
// Longer than this and the drag would feel late.
const longestSeconds = 0.3;
const shortestSeconds = 0.004;

const nextGlide = (
  glide: ScrubGlide | null,
  position: number,
  target: number,
): ScrubGlide => {
  if (!glide) {return {
    from: position,
    to: target,
    length: shortestSeconds,
    age: 0,
  };}

  const length = Math.min(Math.max(glide.age, shortestSeconds), longestSeconds);
  return {
    from: glidePosition(glide),
    to: target,
    length,
    age: 0,
  };
};

export type { ScrubGlide };
export default nextGlide;
