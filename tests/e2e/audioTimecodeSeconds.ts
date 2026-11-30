// An audio-only file shows a DAW-style clock: 0:00:03.47 is 3.47 s.
const audioTimecodeSeconds = (clock: string) => {
  const [time = "", hundredths = "0"] = clock.split(".");
  const [hours = 0, minutes = 0, seconds = 0] = time.split(":").map(Number);
  return hours * 3600 + minutes * 60 + seconds + Number(hundredths) / 100;
};

export default audioTimecodeSeconds;
