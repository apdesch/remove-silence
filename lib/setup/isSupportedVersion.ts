const minimumMajorVersion = 6;

// Git builds ("N-115000-g…", or Gyan's dated "2024-03-11-git-…") carry no
// release number and are newer than any release, so they pass.
const isSupportedVersion = (version: string) => {
  const major = /^n?(\d+)\.\d/.exec(version)?.[1];
  if (major === undefined) return true;
  return Number(major) >= minimumMajorVersion;
};

export default isSupportedVersion;
