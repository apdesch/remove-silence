import type { FC } from "react";

const TapePitchLabel: FC = () => (
  <span className="flex flex-col">
    Tape-style pitch
    <span className="text-xs text-muted-foreground">
      Shuttling and scrubbing change pitch with speed, like tape.
    </span>
  </span>
);

export default TapePitchLabel;
