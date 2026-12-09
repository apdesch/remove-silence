import type { PackageManager } from "./pickPackageManager";

type SystemPackage = "ffmpeg" | "mkcert";

type InstallCommand = Readonly<{
  command: string;
  args: readonly string[];
  note: string | null;
}>;

type BaseCommand = Readonly<{ command: string; args: readonly string[] }>;

type BaseCommands = Readonly<{
  brew: BaseCommand;
  apt: BaseCommand;
  dnf: BaseCommand;
  pacman: BaseCommand;
  winget: BaseCommand;
}>;

type WingetIds = Readonly<{ ffmpeg: string; mkcert: string }>;

const baseCommands: BaseCommands = {
  brew: { command: "brew", args: ["install"] },
  apt: { command: "sudo", args: ["apt", "install"] },
  dnf: { command: "sudo", args: ["dnf", "install"] },
  pacman: { command: "sudo", args: ["pacman", "-S"] },
  winget: { command: "winget", args: ["install", "--exact", "--id"] },
};

const wingetIds: WingetIds = {
  ffmpeg: "Gyan.FFmpeg",
  mkcert: "FiloSottile.mkcert",
};

// Fedora ships only a cut-down ffmpeg-free; the full ffmpeg is in RPM Fusion.
const rpmFusionNote =
  "Fedora's ffmpeg comes from RPM Fusion; enable it first: " +
  "https://rpmfusion.org/Configuration";

const findInstallCommand = (
  name: SystemPackage,
  manager: PackageManager,
): InstallCommand => {
  const base = baseCommands[manager];
  const packageName = manager === "winget" ? wingetIds[name] : name;
  const needsRpmFusion = manager === "dnf" && name === "ffmpeg";
  return {
    command: base.command,
    args: [...base.args, packageName],
    note: needsRpmFusion ? rpmFusionNote : null,
  };
};

export type { InstallCommand, SystemPackage };
export default findInstallCommand;
