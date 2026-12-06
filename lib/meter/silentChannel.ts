// One bar's state, in dBFS, with the times its peak hold and clip light
// run out, in milliseconds on the animation clock.
type MeterChannel = Readonly<{
  level: number;
  hold: number;
  holdUntil: number;
  clipUntil: number;
}>;

// The bottom of the scale's deflection: anything quieter reads as this.
const silentChannel: MeterChannel = {
  level: -70,
  hold: -70,
  holdUntil: 0,
  clipUntil: 0,
};

export type { MeterChannel };
export default silentChannel;
