type VendorFormat = Readonly<{
  name: string;
  owner: string;
  exportFrom: string;
}>;

// Camera raw formats ffmpeg can't decode: each needs its maker's SDK.
const vendorFormats: Readonly<Record<string, VendorFormat>> = {
  braw: {
    name: "Blackmagic RAW",
    owner: "Blackmagic’s",
    exportFrom: "DaVinci Resolve",
  },
  r3d: {
    name: "RED R3D",
    owner: "RED’s",
    exportFrom: "REDCINE-X PRO or DaVinci Resolve",
  },
};

// The way forward for a file ffmpeg can't open (DESIGN_SPEC §10), or null
// for any other file.
const describeVendorFormat = (fileName: string) => {
  const extension = fileName.split(".").at(-1)?.toLowerCase() ?? "";
  const format = vendorFormats[extension];
  if (!format || !fileName.includes(".")) return null;
  return [
    `${fileName} can’t be opened here.`,
    `${format.name} needs ${format.owner} own software.`,
    `Export a ProRes or H.264 copy from ${format.exportFrom},`,
    "then add that file.",
  ].join(" ");
};

export default describeVendorFormat;
