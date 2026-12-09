import { execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

type Step = Readonly<{ name: string; command: string; args: string[] }>;

type StepResult = Readonly<{
  name: string;
  ok: boolean;
  output: string;
  wasShown: boolean;
}>;

// The quick checks share no files once the route types exist, so they run
// at once; the e2e suite builds the app and needs the cores to itself.
const routeTypes: Step = {
  name: "route types",
  command: "next",
  args: ["typegen"],
};

const quickSteps: readonly Step[] = [
  { name: "typecheck", command: "tsc", args: ["--noEmit"] },
  { name: "lint", command: "pnpm", args: ["--silent", "lint"] },
  { name: "knip", command: "pnpm", args: ["--silent", "knip"] },
  { name: "unit", command: "pnpm", args: ["--silent", "test"] },
];

const endToEnd: Step = {
  name: "e2e",
  command: "playwright",
  args: ["test"],
};

// Runs one step, keeping its output; the e2e suite also shows it as it
// goes, since it runs for minutes.
const runStep = (step: Step, isLive = false) => {
  return new Promise<StepResult>((resolve) => {
    const child = spawn(step.command, step.args, { stdio: "pipe" });
    const chunks: string[] = [];
    const keep = (chunk: Buffer) => {
      chunks.push(chunk.toString());
      if (isLive) process.stdout.write(chunk);
    };
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    child.on("error", (error) => chunks.push(String(error)));
    child.on("close", (code) => {
      resolve({
        name: step.name,
        ok: code === 0,
        output: chunks.join(""),
        wasShown: isLive,
      });
    });
  });
};

const git = (args: readonly string[]) => {
  return execFileSync("git", [...args], { encoding: "utf8" }).trim();
};

const isTreeClean = () => git(["status", "--porcelain"]) === "";

// The pre-push hook skips a push whose tree already passed (#160). Only a
// clean tree is recorded: then what was tested is exactly what's committed.
const recordVerifiedTree = () => {
  const path = git(["rev-parse", "--git-path", "verified-tree"]);
  writeFileSync(path, `${git(["rev-parse", "HEAD^{tree}"])}\n`);
};

// Each step's output, then the failures last, so they're the lines left on
// screen rather than buried above a later step's output.
const report = (results: readonly StepResult[]) => {
  const unshown = results.filter(({ wasShown }) => !wasShown);
  for (const { output } of unshown) process.stdout.write(output);
  const failed = results.filter(({ ok }) => !ok);
  for (const { name } of failed) console.error(`verify: ${name} failed`);
};

const hasWarning = (results: readonly StepResult[]) => {
  return results.some(({ output }) => /warning/i.test(output));
};

const runChecks = async (isQuick: boolean) => {
  const types = await runStep(routeTypes);
  if (!types.ok) return [types];
  const quick = await Promise.all(quickSteps.map((step) => runStep(step)));
  if (isQuick || quick.some(({ ok }) => !ok)) return [types, ...quick];
  return [types, ...quick, await runStep(endToEnd, true)];
};

// pnpm verify (or verify:quick, the pre-commit checks without e2e). Fails
// on any build warning, as the hook and CI always have.
const runVerify = async (isQuick: boolean) => {
  const wasClean = isTreeClean();
  const results = await runChecks(isQuick);
  report(results);
  if (results.some(({ ok }) => !ok)) return 1;
  if (hasWarning(results)) {
    console.error("verify: a check printed a warning");
    return 1;
  }
  if (!isQuick && wasClean && isTreeClean()) recordVerifiedTree();
  console.log("verify: every check passed");
  return 0;
};

process.exitCode = await runVerify(process.argv.includes("--quick"));
