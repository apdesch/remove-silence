import type { FC } from "react";

const TapePitchLabel: FC = () => (
  <span className="flex flex-col">
    Tape-style pitch
    <span className="text-xs text-muted-foreground">
      Faster shuttle speeds raise the pitch, like tape.
    </span>
  </span>
);

export default TapePitchLabel;
