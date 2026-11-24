import { useRef } from "react";
import keepPointerInWindow from "@/lib/keepPointerInWindow";

const fractionAcross = (element: HTMLElement, x: number) => {
  const bounds = element.getBoundingClientRect();
  if (bounds.width <= 0) return 0;
  return Math.min(Math.max((x - bounds.left) / bounds.width, 0), 1);
};

// How far across an element a held pointer is, from 0 to 1. It remembers
// the pointer's last position inside the window for keepPointerInWindow.
const usePointerFraction = () => {
  const lastInsideX = useRef(0);
  return (element: HTMLElement, clientX: number) => {
    const x = keepPointerInWindow({
      clientX,
      lastInsideX: lastInsideX.current,
      windowWidth: window.innerWidth,
    });
    if (x === clientX) lastInsideX.current = clientX;
    return fractionAcross(element, x);
  };
};

export default usePointerFraction;
