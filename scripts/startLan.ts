import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";

const port = process.env.PORT ?? "3000";

// The first IPv4 address on a real network (Wi-Fi or Ethernet).
const findLanAddress = () => {
  const addresses = Object.values(networkInterfaces()).flat();
  const found = addresses.find((address) => {
    return address?.family === "IPv4" && !address.internal;
  });
  return found?.address ?? null;
};

// Opt-in LAN mode (PLAN §6): binds to the network address only, never to
// every interface, with a fresh token each run. The guard accepts phones
// only at this address and with this token.
const startLan = () => {
  const ip = findLanAddress();
  if (!ip) {
    console.error("No network address found. Is Wi-Fi or Ethernet on?");
    process.exit(1);
  }
  const token = randomBytes(24).toString("base64url");
  const address = `${ip}:${port}`;
  console.log(`\nOpen on your phone: http://${address}/api/lan?lanToken=${token}\n`);
  spawn("next", ["dev", "-H", ip, "-p", port], {
    stdio: "inherit",
    env: { ...process.env, lanAddress: address, lanToken: token },
  });
};

if (import.meta.main) startLan();

export default startLan;
