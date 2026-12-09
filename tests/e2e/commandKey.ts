import { test } from "@playwright/test";

// The app uses ⌘ on Apple devices, as their own apps do. Playwright's
// ControlOrMeta follows the machine running the tests, not the device.
const commandKey = () => {
  const userAgent = test.info().project.use.userAgent ?? "";
  return /Mac|iPhone|iPad/.test(userAgent) ? "Meta" : "Control";
};

export default commandKey;
