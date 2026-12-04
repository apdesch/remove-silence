import { createContext } from "react";

import type { ScrubAudio } from "./useScrubAudio";

// The open file's scrub audio, for every place the playhead can be
// dragged; null outside a workspace.
const ScrubAudioContext = createContext<ScrubAudio | null>(null);

export default ScrubAudioContext;
