import { tmpdir } from "node:os";
import { join } from "node:path";

const userSuffix = process.getuid ? `-${process.getuid()}` : "";

const E2E_MEDIA_ROOT = join(tmpdir(), `remove-silence-e2e${userSuffix}`);

export default E2E_MEDIA_ROOT;
