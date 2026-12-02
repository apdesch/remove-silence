import { createContext } from "react";

// True when the open file's upload showed as step 1 of 2, so the playback
// copy shows as step 2.
const UploadStepsContext = createContext(false);

export default UploadStepsContext;
