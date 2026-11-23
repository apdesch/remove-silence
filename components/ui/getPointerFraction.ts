import type { PointerEvent } from "react";

// Where the pointer sits across the element, from 0 at its left edge to 1
// at its right, clamped to that range.
const getPointerFraction = (event: PointerEvent<HTMLElement>) => {
  const bounds = event.currentTarget.getBoundingClientRect();
  if (bounds.width <= 0) return 0;
  return Math.min(Math.max((event.clientX - bounds.left) / bounds.width, 0), 1);
};

export default getPointerFraction;
