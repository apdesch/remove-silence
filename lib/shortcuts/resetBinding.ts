import type { Overrides } from "./changeBinding";
import type { ActionId } from "./defaultKeymap";

// Drops an action's saved change, so it goes back to its defaults (minus
// any another change has taken).
const resetBinding = (overrides: Overrides, action: ActionId): Overrides => {
  return Object.fromEntries(Object.entries(overrides).filter(([key]) => {
    return key !== action;
  }));
};

export default resetBinding;
