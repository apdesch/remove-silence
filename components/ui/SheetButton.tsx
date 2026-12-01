import type { FC, ReactNode } from "react";

type SheetButtonProps = { onPress: () => void; children: ReactNode };

const buttonClassName = "flex min-h-11 w-full items-center gap-3 rounded-md px-2 py-2 text-left text-[15px] outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted";

// A 44 px row in a bottom sheet that does something when tapped: runs an
// export, or opens an inner page.
const SheetButton: FC<SheetButtonProps> = ({ onPress, children }) => (
  <button type="button" onClick={onPress} className={buttonClassName}>
    {children}
  </button>
);

export default SheetButton;
