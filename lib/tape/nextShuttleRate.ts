type ShuttleKey = "reverse" | "forward";

// Resolve's feel: small steps below 2×, so the audio only turns
// chipmunk-like around the fourth press. Past 4× browsers mute the media
// element.
const shuttleSpeeds: readonly number[] = [1, 1.25, 1.5, 2, 3, 4];

// J and L as in NLEs: from stopped or the other direction a press plays at
// 1× its way; pressed again it steps up to the next speed.
const nextShuttleRate = (current: number, key: ShuttleKey) => {
  const sign = key === "reverse" ? -1 : 1;
  const isSameWay = current * sign > 0;
  if (!isSameWay) return sign;
  const faster = shuttleSpeeds.find((speed) => speed > Math.abs(current));
  return sign * (faster ?? Math.abs(current));
};

export default nextShuttleRate;
