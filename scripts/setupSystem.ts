import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";

import type { Interface } from "node:readline/promises";
import type {
  InstallCommand,
  SystemPackage,
} from "../lib/setup/findInstallCommand.ts";
import type { PackageManager } from "../lib/setup/pickPackageManager.ts";
import type { PackageStatus } from "./readPackageStatus.ts";

import findInstallCommand from "../lib/setup/findInstallCommand.ts";
import pickPackageManager from "../lib/setup/pickPackageManager.ts";
import readPackageStatus from "./readPackageStatus.ts";
import runQuietly from "./runQuietly.ts";

type Requirement = Readonly<{
  name: SystemPackage;
  commands: readonly string[];
  purpose: string;
  isRequired: boolean;
  downloadPage: string;
}>;

type Ask = (question: string, isDefaultYes: boolean) => Promise<boolean>;

const requirements: readonly Requirement[] = [
  {
    name: "ffmpeg",
    commands: ["ffmpeg", "ffprobe"],
    purpose: "required: it reads, plays and exports every file",
    isRequired: true,
    downloadPage: "https://ffmpeg.org/download.html",
  },
  {
    name: "mkcert",
    commands: ["mkcert"],
    purpose: "optional: only for testing on a phone with pnpm dev:lan",
    isRequired: false,
    downloadPage: "https://github.com/FiloSottile/mkcert#installation",
  },
];

const isInstalled = (command: string) => {
  return runQuietly(command, ["--version"]) !== null;
};

const formatCommand = (install: InstallCommand) => {
  return [install.command, ...install.args].join(" ");
};

// Prompts only in a terminal a person is at; CI and piped runs just report.
const canAsk = () => Boolean(process.stdin.isTTY) && !process.env.CI;

// One reader for the whole run: a new one per question would drop answers
// already typed. Ctrl+D closes it, and every later question reads as no.
const createAsk = (prompt: Interface): Ask => {
  return async (question, isDefaultYes) => {
    const hint = isDefaultYes ? "[Y/n]" : "[y/N]";
    const answer = await prompt.question(`${question} ${hint} `).catch(() => {
      return null;
    });
    if (answer === null) {
      console.log();
      return false;
    }
    const word = answer.trim().toLowerCase();
    if (word === "") return isDefaultYes;
    return word === "y" || word === "yes";
  };
};

const openPrompt = () => {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  prompt.on("SIGINT", () => {
    console.log();
    process.exit(130);
  });
  return prompt;
};

const describeProblem = (requirement: Requirement, status: PackageStatus) => {
  const { name, purpose } = requirement;
  const problem = status === "outdated" ? "is older than 6" : "wasn't found";
  return `${name} ${problem} (${purpose})`;
};

const offerInstall = async (
  requirement: Requirement,
  install: InstallCommand,
  ask: Ask | null,
) => {
  console.log(`  Install it with: ${formatCommand(install)}`);
  if (install.note) console.log(`  ${install.note}`);
  if (!ask) return false;

  const isWanted = await ask("  Install it now?", requirement.isRequired);
  if (!isWanted) return false;

  spawnSync(install.command, install.args, { stdio: "inherit" });
  return readPackageStatus(requirement.commands) === "ready";
};

type Setup = Readonly<{ manager: PackageManager | null; ask: Ask | null }>;

const setUpRequirement = async (requirement: Requirement, setup: Setup) => {
  const status = readPackageStatus(requirement.commands);
  if (status === "ready") {
    console.log(`✓ ${requirement.name} is installed`);
    return true;
  }

  console.log(`✗ ${describeProblem(requirement, status)}`);
  const { manager, ask } = setup;
  if (status === "outdated" || manager === null) {
    console.log(`  Get it from ${requirement.downloadPage}`);
    return false;
  }

  const install = findInstallCommand(requirement.name, manager);
  const isInstalledNow = await offerInstall(requirement, install, ask);
  if (isInstalledNow) console.log(`✓ ${requirement.name} is installed`);
  return isInstalledNow;
};

const setUpSystem = async () => {
  const manager = pickPackageManager(process.platform, isInstalled);
  const prompt = canAsk() ? openPrompt() : null;
  const ask = prompt && createAsk(prompt);
  const missingRequired: string[] = [];
  for (const requirement of requirements) {
    // One at a time: each may ask a question and run an installer.
    const isMet = await setUpRequirement(requirement, { manager, ask });
    const isMissing = !isMet && requirement.isRequired;
    if (isMissing) missingRequired.push(requirement.name);
  }
  prompt?.close();

  if (missingRequired.length > 0) {
    const names = missingRequired.join(", ");
    console.error(`\n${names} is still missing; the app can't run without it.`);
    process.exit(1);
  }

  console.log("\nReady: run pnpm dev, or pnpm build && pnpm start.");
};

await setUpSystem();
