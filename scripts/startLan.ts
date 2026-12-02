import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { networkInterfaces } from "node:os";
import { join } from "node:path";

const port = process.env.PORT ?? "3000";
const certificateDirectory = "certificates";
const keyPath = join(certificateDirectory, "lan-key.pem");
const certPath = join(certificateDirectory, "lan.pem");

// The first IPv4 address on a real network (Wi-Fi or Ethernet).
const findLanAddress = () => {
  const addresses = Object.values(networkInterfaces()).flat();
  const found = addresses.find((address) => {
    return address?.family === "IPv4" && !address.internal;
  });
  return found?.address ?? null;
};

const stop = (message: string) => {
  console.error(message);
  process.exit(1);
};

// Where mkcert keeps its root certificate (the file the phone trusts);
// null when mkcert isn't installed.
const findCertificateRoot = () => {
  const result = spawnSync("mkcert", ["-CAROOT"], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
};

// A certificate for this address, signed by mkcert's local root. Making
// one needs no password: only `mkcert -install` (trusting the root on this
// computer) does, and the phone is what needs to trust it.
const makeCertificate = (ip: string) => {
  mkdirSync(certificateDirectory, { recursive: true });
  const args = ["-key-file", keyPath, "-cert-file", certPath, ip];
  const result = spawnSync("mkcert", args, { stdio: "ignore" });
  return result.status === 0;
};

const printLink = (address: string, token: string, root: string) => {
  console.log(`\nTrust this on your phone once: ${join(root, "rootCA.pem")}`);
  console.log(`Open on your phone: https://${address}/api/lan?lanToken=${token}\n`);
};

// pnpm dev:lan --touch-debug: circles under each finger and a log of
// touch events, for screen recordings of touch bugs.
const isTouchDebug = process.argv.includes("--touch-debug");

const startNext = (ip: string, address: string, token: string) => {
  const https = [
    "--experimental-https",
    "--experimental-https-key",
    keyPath,
    "--experimental-https-cert",
    certPath,
  ];
  spawn("next", ["dev", "-H", ip, "-p", port, ...https], {
    stdio: "inherit",
    env: {
      ...process.env,
      lanAddress: address,
      lanToken: token,
      NEXT_PUBLIC_TOUCH_DEBUG: isTouchDebug ? "1" : "",
    },
  });
};

// Opt-in LAN mode (PLAN §6): binds to the network address only, never to
// every interface, with a fresh token each run. The guard accepts phones
// only at this address and with this token. HTTPS, because iPhone Safari
// runs AudioWorklet (scrub and reverse audio) only on a secure page; the
// certificate comes from mkcert, installed like ffmpeg (README).
const startLan = () => {
  const ip = findLanAddress();
  if (!ip) return stop("No network address found. Is Wi-Fi or Ethernet on?");

  const root = findCertificateRoot();
  if (!root) return stop("mkcert not found. See the README's Requirements.");

  const isMade = makeCertificate(ip);
  if (!isMade) return stop(`mkcert couldn't make a certificate for ${ip}.`);

  const token = randomBytes(24).toString("base64url");
  const address = `${ip}:${port}`;
  printLink(address, token, root);
  startNext(ip, address, token);
};

if (import.meta.main) startLan();

export default startLan;
