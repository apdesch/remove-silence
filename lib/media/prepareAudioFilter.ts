type AudioRepair = Readonly<{
  // Samples the audio starts after the first frame (before, if negative).
  offsetSamples: number;
  // Float audio with NaN or infinite samples in it.
  hasInvalidSamples: boolean;
}>;

// One invalid sample stops the AAC and MP3 encoders, and spreads through
// any filter after it (#264). Slow, so only for a file that has some.
const silenceInvalid =
  "aeval='if(isnan(val(ch))+isinf(val(ch)),0,val(ch))':c=same";

// Silence before audio that starts after the first frame, or none of the
// sound from before it. The samples are stamped again by their count, so
// nothing downstream sees the gap.
const alignToPicture = (offsetSamples: number) => {
  const align = offsetSamples > 0
    ? `adelay=delays=${offsetSamples}S:all=1`
    : `atrim=start_sample=${-offsetSamples}`;
  return `${align},asetpts=N/SR/TB`;
};

// The ffmpeg filter every read of an upload's audio starts with: invalid
// samples silenced, and the sound lined up with the first frame. Null when
// the audio needs neither.
const prepareAudioFilter = (audio: AudioRepair) => {
  const { offsetSamples, hasInvalidSamples } = audio;
  const filters = [
    ...(hasInvalidSamples ? [silenceInvalid] : []),
    ...(offsetSamples === 0 ? [] : [alignToPicture(offsetSamples)]),
  ];
  return filters.length > 0 ? filters.join(",") : null;
};

export type { AudioRepair };
export default prepareAudioFilter;
