type ScrubHearing = Readonly<{ heardSeconds: number; isHeard: boolean }>;

// While a drag is held, the meter hears the audio the playhead moves on
// to: half a frame or more from where it last heard. A hand resting on the
// pointer still nudges it, seeking back and forth over one spot, and that
// shouldn't hold the bars up. The press itself plays nothing.
const followScrub = (
  heardSeconds: number | null,
  seconds: number,
  frameSeconds: number,
): ScrubHearing => {
  if (heardSeconds === null) return { heardSeconds: seconds, isHeard: false };
  const moved = Math.abs(seconds - heardSeconds);
  if (moved < frameSeconds / 2) return { heardSeconds, isHeard: false };
  return { heardSeconds: seconds, isHeard: true };
};

export default followScrub;
