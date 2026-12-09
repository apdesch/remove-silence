import type { ScrubGlide } from "./nextGlide";

// Where the gliding target is now: from the last place toward the
// pointer, reaching it once the glide's length has passed.
const glidePosition = (glide: ScrubGlide) => {
  const share = Math.min(glide.age / glide.length, 1);
  return glide.from + (glide.to - glide.from) * share;
};

export default glidePosition;
