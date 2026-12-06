import type { FC, ReactNode } from "react";

type MeterDrawerProps = { children: ReactNode };

// Slides in over the picture's right edge and pushes nothing; with reduced
// motion it appears without sliding.
const drawerClassName = "absolute inset-y-0 right-0 z-10 w-[84px] border-l border-border bg-card/95 py-2 transition-transform duration-200 starting:translate-x-full motion-reduce:transition-none";

const MeterDrawer: FC<MeterDrawerProps> = ({ children }) => (
  <div className={drawerClassName} data-testid="meter-drawer">
    {children}
  </div>
);

export default MeterDrawer;
