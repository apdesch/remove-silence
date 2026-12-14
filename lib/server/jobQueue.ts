import readSharedQueue from "./readSharedQueue";

// Encodes someone is waiting for: playback copies the browser needs,
// scrub audio and exports, one at a time in order.
const jobQueue = readSharedQueue(Symbol.for("remove-silence.jobQueue"));

export default jobQueue;
