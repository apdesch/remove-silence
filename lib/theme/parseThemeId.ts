import defaultThemeId from "./defaultThemeId";
import themes from "./themes";

const parseThemeId = (value: unknown) => {
  const match = themes.find((theme) => theme.id === value);
  return match?.id ?? defaultThemeId;
};

export default parseThemeId;
