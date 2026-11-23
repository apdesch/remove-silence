const parseVersion = (output: string) => {
  return /^\S+ version (\S+)/.exec(output)?.[1] ?? null;
};

export default parseVersion;
