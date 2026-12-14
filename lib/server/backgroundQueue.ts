import readSharedQueue from "./readSharedQueue";

// Encodes nobody waits for (a playback copy that only makes seeking
// quicker), in their own lane so they never hold up the main queue.
const backgroundQueue = readSharedQueue(
  Symbol.for("remove-silence.backgroundQueue"),
);

export default backgroundQueue;
