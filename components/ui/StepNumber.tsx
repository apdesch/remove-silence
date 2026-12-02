import type { FC } from "react";

type StepNumberProps = { step: number };

// "1/2 Uploading…", "2/2 Making a playback copy…": an upload that a
// playback copy follows counts as two steps.
const StepNumber: FC<StepNumberProps> = ({ step }) => (
  <>
    <span className="font-normal tabular-nums opacity-70">{step}/2</span>{" "}
  </>
);

export default StepNumber;
