import { rename, rm, writeFile } from "node:fs/promises";

import type { JobControls } from "./createJobQueue";
import type { ExportFiles, ExportInput, ExportPlan } from "./planExport";

import readProgressSeconds from "@/lib/export/readProgressSeconds";

import planExport from "./planExport";
import runFfmpegJob from "./runFfmpegJob";

const encode = (plan: ExportPlan, controls: JobControls) => {
  return runFfmpegJob({
    job: "Export",
    args: plan.args,
    signal: controls.signal,
    onProgress: (text) => {
      const seconds = readProgressSeconds(text);
      if (seconds === null || plan.keptSeconds <= 0) return;
      controls.onProgress(Math.min(seconds / plan.keptSeconds, 1));
    },
  });
};

const discard = async (files: ExportFiles) => {
  await rm(files.partial, { force: true });
  await rm(files.filter, { force: true });
  return false;
};

// The download route finds the file and its name through this record.
const keep = async (plan: ExportPlan) => {
  const { files } = plan;
  await rename(files.partial, files.output);
  await rm(files.filter, { force: true });
  const extension = files.output.split(".").at(-1);
  const details = { fileName: plan.downloadName, extension };
  await writeFile(files.details, JSON.stringify(details), { mode: 0o600 });
  return true;
};

// Plans the export, runs ffmpeg and keeps the file only if it finished.
const makeExport = async (input: ExportInput, controls: JobControls) => {
  const plan = await planExport(input);
  if (!plan) return false;

  const isEncoded = await encode(plan, controls);
  if (!isEncoded) return discard(plan.files);

  return keep(plan);
};

export default makeExport;
