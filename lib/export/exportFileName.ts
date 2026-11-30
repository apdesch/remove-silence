// "interview.mov" exported as MP4 downloads as "interview-cut.mp4".
const exportFileName = (fileName: string, extension: string) => {
  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  return `${base || "export"}-cut.${extension}`;
};

export default exportFileName;
