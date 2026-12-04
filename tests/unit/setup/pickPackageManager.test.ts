import { describe, expect, it } from "vitest";

import pickPackageManager from "@/lib/setup/pickPackageManager";

const installed = (...commands: string[]) => {
  return (command: string) => commands.includes(command);
};

describe("pickPackageManager", () => {
  it("uses Homebrew on macOS and winget on Windows", () => {
    expect(pickPackageManager("darwin", installed("brew"))).toBe("brew");
    expect(pickPackageManager("win32", installed("winget"))).toBe("winget");
  });

  it("takes the first Linux manager that's installed", () => {
    expect(pickPackageManager("linux", installed("pacman"))).toBe("pacman");
    expect(pickPackageManager("linux", installed("dnf", "apt"))).toBe("apt");
  });

  it("never offers another system's manager", () => {
    expect(pickPackageManager("linux", installed("brew"))).toBeNull();
    expect(pickPackageManager("darwin", installed())).toBeNull();
    expect(pickPackageManager("freebsd", installed("apt"))).toBeNull();
  });
});
