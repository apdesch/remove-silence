import { execFileSync } from "node:child_process";
import { rm } from "node:fs/promises";

import makeFixtures from "../../scripts/makeFixtures";
import e2eMediaRoot from "./e2eMediaRoot";

// WebKit plays the tone fixtures through the system's sound server; a silent
// virtual sound card (named in playwright.config.ts) keeps them off the
// speakers while keeping playback on a real clock.
const soundCardName = "remove-silence-tests";

const runPactl = (args: readonly string[]) => {
  try {
    return execFileSync("pactl", [...args], { encoding: "utf8" }).trim();
  } catch {
    return null;
  }
};

const addSilentSoundCard = () => {
  const sinks = runPactl(["list", "short", "sinks"]);
  if (sinks === null || sinks.includes(soundCardName)) return null;
  return runPactl([
    "load-module",
    "module-null-sink",
    `sink_name=${soundCardName}`,
    "sink_properties=device.description=Remove-Silence-tests",
  ]);
};

const globalSetup = async () => {
  await rm(e2eMediaRoot, { recursive: true, force: true });
  makeFixtures();
  const moduleId = addSilentSoundCard();
  return () => {
    if (moduleId) runPactl(["unload-module", moduleId]);
  };
};

export default globalSetup;
