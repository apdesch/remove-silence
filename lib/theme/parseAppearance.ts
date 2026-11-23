import appearances, { type Appearance } from "./appearances";

const parseAppearance = (value: unknown): Appearance => {
  const match = appearances.find((appearance) => appearance === value);
  return match ?? "system";
};

export default parseAppearance;
