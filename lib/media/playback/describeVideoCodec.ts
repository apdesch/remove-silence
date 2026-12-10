type CodecName = Readonly<{ codec: string; profile: string | null }>;

const codecNames: Readonly<Record<string, string>> = {
  h264: "H.264",
  hevc: "HEVC",
  vp8: "VP8",
  vp9: "VP9",
  av1: "AV1",
  mpeg2video: "MPEG-2",
  mpeg4: "MPEG-4",
  mjpeg: "Motion JPEG",
};

// ffprobe's ProRes profiles, as editors say them.
const proresNames: Readonly<Record<string, string>> = {
  "Proxy": "ProRes 422 Proxy",
  "LT": "ProRes 422 LT",
  "Standard": "ProRes 422",
  "HQ": "ProRes 422 HQ",
  "4444": "ProRes 4444",
  "4444 XQ": "ProRes 4444 XQ",
};

// DNxHD's newer profiles ("DNXHR HQX") are sold as their own name.
const describeDnx = (profile: string | null) => {
  const name = profile ?? "";
  if (!name.startsWith("DNXHR")) return "DNxHD";
  return `DNxHR ${name.slice(6)}`.trim();
};

// The codec as an editor would name it, for "This browser can't play
// ProRes 422 HQ video" (DESIGN_SPEC §10).
const describeVideoCodec = ({ codec, profile }: CodecName) => {
  if (codec === "prores") return proresNames[profile ?? ""] ?? "ProRes";
  if (codec === "dnxhd") return describeDnx(profile);
  return codecNames[codec] ?? codec.toUpperCase();
};

export default describeVideoCodec;
