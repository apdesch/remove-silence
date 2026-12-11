import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import type { Encoding } from "@/lib/export/chooseEncoding";
import type { ExportRequest } from "@/lib/export/parseExportRequest";
import type { ExportSource } from "./readExportSource";

import buildCutFilter from "@/lib/export/buildCutFilter";
import buildExportArgs from "@/lib/export/buildExportArgs";
import chooseEncoding from "@/lib/export/chooseEncoding";
import exportFileName from "@/lib/export/exportFileName";

import readExportSource from "./readExportSource";
import readFilterArgs from "./readFilterArgs";

type ExportInput = Readonly<{
  exportId: string;
  record: unknown;
  sourcePath: string;
  exportsDirectory: string;
  request: ExportRequest;
}>;

type ExportFiles = Readonly<{
  output: string;
  partial: string;
  filter: string;
  details: string;
}>;

type ExportPlan = Readonly<{
  args: readonly string[];
  files: ExportFiles;
  keptSeconds: number;
  downloadName: string;
}>;

const toFiles = (input: ExportInput, extension: string): ExportFiles => {
  const base = join(input.exportsDirectory, input.exportId);
  return {
    output: `${base}.${extension}`,
    partial: `${base}.${extension}.partial`,
    filter: `${base}.filter`,
    details: `${base}.json`,
  };
};

// With gaps the file keeps the original's length.
const sumKeptSeconds = (input: ExportInput, source: ExportSource) => {
  if (input.request.mode === "gaps") return source.durationSeconds;
  const { numerator, denominator } = source.rate;
  const frames = input.request.kept.reduce((total, range) => {
    return total + range.end - range.start;
  }, 0);
  return (frames * denominator) / numerator;
};

const keepsFrameTimes = (input: ExportInput, source: ExportSource) => {
  return input.request.mode === "gaps" && source.isVariableFrameRate;
};

const writeFilter = async (
  input: ExportInput,
  source: ExportSource,
  encoding: Encoding,
) => {
  const filter = buildCutFilter(input.request.kept, {
    rate: source.rate,
    isVariableFrameRate: source.isVariableFrameRate,
    sampleRate: source.sampleRate,
    audioOffset: source.audioOffset,
    hasVideo: encoding.video !== null,
    mode: input.request.mode,
    fades: input.request.fades,
  });
  const files = toFiles(input, encoding.extension);
  await mkdir(input.exportsDirectory, { recursive: true, mode: 0o700 });
  await writeFile(files.filter, filter, { mode: 0o600 });
  return files;
};

// Everything an export run needs: the files it writes, its ffmpeg
// arguments and its length for progress. Null when the upload's details
// can't be read.
const planExport = async (input: ExportInput): Promise<ExportPlan | null> => {
  const source = readExportSource(input.record);
  if (!source) return null;
  const encoding = chooseEncoding(input.request.format, source.codecs);
  const files = await writeFilter(input, source, encoding);
  const args = buildExportArgs({
    ...source,
    sourcePath: input.sourcePath,
    outputPath: files.partial,
    encoding,
    keepsFrameTimes: keepsFrameTimes(input, source),
    filterArgs: await readFilterArgs(files.filter),
  });
  return {
    args,
    files,
    keptSeconds: sumKeptSeconds(input, source),
    downloadName: exportFileName(source.codecs.fileName, encoding.extension),
  };
};

export type { ExportFiles, ExportInput, ExportPlan };
export default planExport;
