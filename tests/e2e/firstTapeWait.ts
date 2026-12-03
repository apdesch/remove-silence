type Wait = { timeout: number };

// The first J or drag opens the audio graph, loads the tape worklet and
// fetches the first chunk of audio, which can take several seconds on a
// busy machine (#30). Later movements need only the default wait.
const firstTapeWait: Wait = { timeout: 15_000 };

export default firstTapeWait;
