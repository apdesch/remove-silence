import type { Appearance } from "./appearances";

import appearances from "./appearances";

const parseAppearance = (value: unknown): Appearance => {
  const match = appearances.find((appearance) => appearance === value);
  return match ?? "system";
};

export default parseAppearance;
