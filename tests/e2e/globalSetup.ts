import { rm } from "node:fs/promises";

import makeFixtures from "../../scripts/makeFixtures";
import e2eMediaRoot from "./e2eMediaRoot";

const globalSetup = async () => {
  await rm(e2eMediaRoot, { recursive: true, force: true });
  makeFixtures();
};

export default globalSetup;
