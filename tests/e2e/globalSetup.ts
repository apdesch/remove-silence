import { rm } from "node:fs/promises";
import { makeFixtures } from "../../scripts/makeFixtures";
import E2E_MEDIA_ROOT from "./mediaRoot";

const globalSetup = async () => {
  await rm(E2E_MEDIA_ROOT, {
    recursive: true,
    force: true
  });
  makeFixtures();
};

export default globalSetup;
