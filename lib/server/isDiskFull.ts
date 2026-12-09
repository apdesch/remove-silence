const diskFullMessage = "No space left on device";

// Node reports a full disk as ENOSPC; ffmpeg prints that error's message.
const isDiskFull = (failure: unknown) => {
  if (typeof failure === "string") return failure.includes(diskFullMessage);
  if (typeof failure !== "object" || failure === null) return false;
  return "code" in failure && failure.code === "ENOSPC";
};

export default isDiskFull;
