import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

type ExportDetails = Readonly<{ fileName: string; extension: string }>;

const exportDetailsSchema: z.ZodType<ExportDetails> = z.object({
  fileName: z.string().min(1),
  extension: z.string().regex(/^[a-z0-9]{1,5}$/),
});

// A finished export's download name and file path, or null until it's
// made. The path is rebuilt from the id and a checked extension, never
// read from disk as is.
const readExportDetails = async (directory: string, exportId: string) => {
  const text = await readFile(join(directory, `${exportId}.json`), "utf8")
    .catch(() => null);
  if (text === null) return null;
  const parsed = exportDetailsSchema.safeParse(JSON.parse(text));
  if (!parsed.success) return null;
  const { fileName, extension } = parsed.data;
  return { fileName, path: join(directory, `${exportId}.${extension}`) };
};

export default readExportDetails;
