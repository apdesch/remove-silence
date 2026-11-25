import type { LanAccess } from "@/lib/security/isLanRequest";

// Set only by scripts/startLan.ts; a short token is ignored, so a
// half-configured server stays local-only.
const readLanAccess = (): LanAccess | null => {
  const address = process.env.lanAddress;
  const token = process.env.lanToken;
  if (!address || !token || token.length < 32) return null;
  return { address, token };
};

export default readLanAccess;
