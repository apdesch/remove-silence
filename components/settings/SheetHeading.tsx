import type { FC } from "react";

type SheetHeadingProps = { id: string; children: string };

const headingClassName = "px-2 pt-3 pb-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase";

// A section heading in the Settings sheet, styled like the menu's labels;
// its id names the group of rows under it.
const SheetHeading: FC<SheetHeadingProps> = ({ id, children }) => (
  <h3 id={id} className={headingClassName}>
    {children}
  </h3>
);

export default SheetHeading;
