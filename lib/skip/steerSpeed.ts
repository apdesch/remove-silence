const closeEnough = 0.012;
const gain = 6;
const largestNudge = 0.25;

// The standby player's speed while it runs muted up to the cut: faster
// when it's behind (in seconds), slower when it's ahead, so both players
// reach the cut together. Muted, the change can't be heard.
const steerSpeed = (speed: number, behind: number) => {
  if (Math.abs(behind) < closeEnough) return speed;
  const nudge = Math.min(Math.max(behind * gain, -largestNudge), largestNudge);
  return speed * (1 + nudge);
};

export default steerSpeed;
