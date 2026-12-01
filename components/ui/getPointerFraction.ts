import type { PointerEvent } from "react";

const getPointerFraction = (event: PointerEvent<HTMLElement>) => {
  const bounds = event.currentTarget.getBoundingClientRect();
  if (bounds.width <= 0) return 0;
  return Math.min(Math.max((event.clientX - bounds.left) / bounds.width, 0), 1);
};

export default getPointerFraction;
