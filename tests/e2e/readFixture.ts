import { readFileSync } from "node:fs";

import fixturePath from "../../scripts/fixturePath";

const readFixture = (name: string) => readFileSync(fixturePath(name));

export default readFixture;
