import { createContext } from "react";

type Mute = Readonly<{ isMuted: boolean; toggleMute: () => void }>;

// The open file's mute, for the volume popover; null outside a workspace.
// It isn't remembered, so a reload never starts silent.
const MuteContext = createContext<Mute | null>(null);

export type { Mute };
export default MuteContext;
