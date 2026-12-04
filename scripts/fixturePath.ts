import { join } from "node:path";

import fixtureDirectory from "./fixtureDirectory.ts";

const fixturePath = (name: string) => join(fixtureDirectory, name);

export default fixturePath;
