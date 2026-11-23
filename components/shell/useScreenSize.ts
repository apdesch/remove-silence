import { useSyncExternalStore } from "react";

type ScreenSize = "phone" | "tablet" | "desktop";

const desktopQuery = "(min-width: 1024px)";
const tabletQuery = "(min-width: 640px)";

const subscribe = (onChange: () => void) => {
  const queries = [desktopQuery, tabletQuery].map(window.matchMedia);
  for (const query of queries) query.addEventListener("change", onChange);
  return () => {
    for (const query of queries) query.removeEventListener("change", onChange);
  };
};

const readScreenSize = (): ScreenSize => {
  if (window.matchMedia(desktopQuery).matches) return "desktop";
  if (window.matchMedia(tabletQuery).matches) return "tablet";
  return "phone";
};

// Matches the layout's lg and sm breakpoints, so each control is rendered
// in exactly one place for the current screen.
const useScreenSize = () => {
  return useSyncExternalStore(subscribe, readScreenSize, () => "desktop");
};

export default useScreenSize;
