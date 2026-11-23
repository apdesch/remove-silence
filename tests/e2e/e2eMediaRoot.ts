import { tmpdir } from "node:os";
import { join } from "node:path";

const userSuffix = process.getuid ? `-${process.getuid()}` : "";

const e2eMediaRoot = join(tmpdir(), `remove-silence-e2e${userSuffix}`);

export default e2eMediaRoot;
