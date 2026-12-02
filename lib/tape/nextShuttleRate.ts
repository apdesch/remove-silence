type ShuttleKey = "reverse" | "forward";

// Quarter steps up to 2×, so speech stays clear for several presses
// before it turns chipmunk-like; then 3× and 4× for skimming. Past 4×
// browsers mute the media element.
const shuttleSpeeds: readonly number[] = [1, 1.25, 1.5, 1.75, 2, 3, 4];

// J and L as in NLEs: from stopped or the other direction a press plays at
// the chosen playback speed its way; pressed again it steps up to the next
// speed on the ladder.
const nextShuttleRate = (current: number, key: ShuttleKey, base = 1) => {
  const sign = key === "reverse" ? -1 : 1;
  const isSameWay = current * sign > 0;
  if (!isSameWay) return sign * base;
  const faster = shuttleSpeeds.find((speed) => speed > Math.abs(current));
  return sign * (faster ?? Math.abs(current));
};

export default nextShuttleRate;
