const toHex = (byte: number) => byte.toString(16).padStart(2, "0");

// The WebCodecs codec string for H.264, "avc1." plus the profile,
// constraint flags and level from an avcC record (which starts with 1).
// Other codecs and Annex-B streams give null, and reverse video falls
// back to stepping the element.
const avcCodecString = (codecName: string, extradata: Uint8Array) => {
  const [version, profile, flags, level] = extradata;
  const isAvcC = codecName === "h264" && version === 1;
  if (!isAvcC || level === undefined) return null;
  return `avc1.${toHex(profile ?? 0)}${toHex(flags ?? 0)}${toHex(level)}`;
};

export default avcCodecString;
