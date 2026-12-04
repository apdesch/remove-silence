import { createContext } from "react";

import type { TapeClock } from "./createTapeClock";

// The open file's tape clock, so every time display follows the tape
// without a prop through each layer; null outside a workspace.
const TapeClockContext = createContext<TapeClock | null>(null);

export default TapeClockContext;
