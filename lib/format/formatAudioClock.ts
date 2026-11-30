import padTwo from "@/lib/padTwo";

// An audio file's clock, as DAWs show it (Pro Tools' Min:Secs, Logic's
// Time): hours:minutes:seconds and hundredths after a dot, which also
// says these aren't video frames. Hundredths are the edit grid.
const formatAudioClock = (hundredths: number) => {
  const isUsable = Number.isSafeInteger(hundredths) && hundredths >= 0;
  if (!isUsable) return "-:--:--.--";
  const seconds = Math.floor(hundredths / 100);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const parts = [hours, padTwo(minutes), padTwo(seconds % 60)].join(":");
  return `${parts}.${padTwo(hundredths % 100)}`;
};

export default formatAudioClock;
