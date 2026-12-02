// Output samples between grain starts: half a 2,048-sample grain (about
// 43 ms at 48 kHz), so two grains always overlap.
const grainHop = 1024;

export default grainHop;
