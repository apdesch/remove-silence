import { useState } from "react";

import useScreenSize from "./useScreenSize";

// Until the user picks, CSS decides: open as a column on large screens,
// closed below them. That keeps the first paint right without waiting for JS.
type DrawerChoice = "default" | "open" | "closed";

type DetectionDrawer = {
  choice: DrawerChoice;
  isOpen: boolean;
  toggle: () => void;
};

const useDetectionDrawer = (): DetectionDrawer => {
  const [choice, setChoice] = useState<DrawerChoice>("default");
  const isLargeScreen = useScreenSize() === "desktop";
  const isOpen = choice === "open" || (choice === "default" && isLargeScreen);
  const toggle = () => setChoice(isOpen ? "closed" : "open");
  return { choice, isOpen, toggle };
};

export type { DetectionDrawer, DrawerChoice };
export default useDetectionDrawer;
