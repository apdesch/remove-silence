// One cookie's value from a Cookie header, or null.
const readCookie = (header: string | null, name: string) => {
  const pairs = (header ?? "").split(";").map((pair) => pair.trim());
  const found = pairs.find((pair) => pair.startsWith(`${name}=`));
  return found ? found.slice(name.length + 1) : null;
};

export default readCookie;
