type PackageManager = "brew" | "apt" | "dnf" | "pacman" | "winget";

const managersByPlatform = new Map<string, readonly PackageManager[]>([
  ["darwin", ["brew"]],
  ["linux", ["apt", "dnf", "pacman"]],
  ["win32", ["winget"]],
]);

const pickPackageManager = (
  platform: string,
  isInstalled: (command: string) => boolean,
): PackageManager | null => {
  const candidates = managersByPlatform.get(platform) ?? [];
  return candidates.find(isInstalled) ?? null;
};

export type { PackageManager };
export default pickPackageManager;
