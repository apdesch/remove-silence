// Audio-only timecode counts hundredths: 00:00:03:47 is 3.47 s.
const audioTimecodeSeconds = (timecode: string) => {
  const [hours = 0, minutes = 0, seconds = 0, frames = 0] = timecode
    .split(":")
    .map(Number);
  return hours * 3600 + minutes * 60 + seconds + frames / 100;
};

export default audioTimecodeSeconds;
