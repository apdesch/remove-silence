import { createContext } from "react";

import type { MediaPlayback } from "./useMediaPlayback";

// The open file's playability and playback copy, worked out before the
// workspace opens; null outside one.
const MediaPlaybackContext = createContext<MediaPlayback | null>(null);

export default MediaPlaybackContext;
