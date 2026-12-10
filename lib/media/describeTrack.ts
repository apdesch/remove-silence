type TrackLabels = Readonly<{ full: string; short: string; tiny: string }>;

// Which audio track is used, always the first, at the length each screen
// has room for.
const describeTrack = (trackCount: number): TrackLabels => ({
  full: `Audio track 1 of ${trackCount}`,
  short: `Track 1 of ${trackCount}`,
  tiny: `Track 1/${trackCount}`,
});

export default describeTrack;
