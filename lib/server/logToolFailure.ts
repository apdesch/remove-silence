const tailLineCount = 20;

// The last lines are where ffmpeg says why it stopped; the rest is mostly
// its stream listing.
const readTail = (stderr: string) => {
  const lines = stderr.split(/\r?\n/).filter((line) => line.trim() !== "");
  return lines.slice(-tailLineCount);
};

// The terminal only, never the page: a bug report can quote it, while the
// person using the app keeps the friendly message.
const logToolFailure = (job: string, reason: string, stderr: string) => {
  const tail = readTail(stderr).map((line) => `  ${line}`);
  console.error([`${job} failed (${reason})`, ...tail].join("\n"));
};

export default logToolFailure;
