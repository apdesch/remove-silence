import { describe, expect, it } from "vitest";

import findInstallCommand from "@/lib/setup/findInstallCommand";

describe("findInstallCommand", () => {
  it("installs with sudo on Linux and without it elsewhere", () => {
    expect(findInstallCommand("ffmpeg", "apt")).toEqual({
      command: "sudo",
      args: ["apt", "install", "ffmpeg"],
      note: null,
    });
    expect(findInstallCommand("mkcert", "pacman").args).toEqual([
      "pacman",
      "-S",
      "mkcert",
    ]);
    expect(findInstallCommand("ffmpeg", "brew")).toEqual({
      command: "brew",
      args: ["install", "ffmpeg"],
      note: null,
    });
  });

  it("uses winget's package ids", () => {
    expect(findInstallCommand("ffmpeg", "winget").args).toEqual([
      "install",
      "--exact",
      "--id",
      "Gyan.FFmpeg",
    ]);
    expect(findInstallCommand("mkcert", "winget").args).toContain(
      "FiloSottile.mkcert",
    );
  });

  it("points Fedora to RPM Fusion for ffmpeg only", () => {
    expect(findInstallCommand("ffmpeg", "dnf").note).toContain("RPM Fusion");
    expect(findInstallCommand("mkcert", "dnf").note).toBeNull();
  });
});
