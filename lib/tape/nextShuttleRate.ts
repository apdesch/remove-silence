type ShuttleKey = "reverse" | "forward";

const topSpeed = 4;

// J and L as in NLEs: from stopped or the other direction a press plays at
// 1× its way; pressed again it doubles, up to 4× (past that browsers mute
// the media element).
const nextShuttleRate = (current: number, key: ShuttleKey) => {
  const sign = key === "reverse" ? -1 : 1;
  const isSameWay = current * sign > 0;
  if (!isSameWay) return sign;
  return sign * Math.min(Math.abs(current) * 2, topSpeed);
};

export default nextShuttleRate;
