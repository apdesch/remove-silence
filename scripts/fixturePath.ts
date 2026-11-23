import { join } from "node:path";
import fixtureDirectory from "./fixtureDirectory";

const fixturePath = (name: string) => join(fixtureDirectory, name);

export default fixturePath;
