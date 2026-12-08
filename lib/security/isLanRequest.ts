type LanAccess = Readonly<{ address: string; token: string }>;

type LanRequest = Readonly<{
  host: string | null;
  origin: string | null;
  fetchSite: string | null;
  token: string | null;
}>;

// Compares every character whatever the input, so the time taken never
// hints at how much of a guessed token was right.
const isSameToken = (given: string, expected: string) => {
  let difference = given.length ^ expected.length;
  for (let index = 0; index < expected.length; index += 1) {
    const code = given.charCodeAt(index % (given.length || 1));
    difference |= code ^ expected.charCodeAt(index);
  }
  return difference === 0;
};

// LAN mode (pnpm dev:lan, PLAN §6): a phone on the same network may use
// the app at the exact HTTPS address the server printed, and only with its
// token. Off unless the server was started that way.
const isLanRequest = (request: LanRequest, lan: LanAccess | null) => {
  if (!lan || request.host !== lan.address) return false;
  if (request.fetchSite === "cross-site") return false;
  const isOwnOrigin = request.origin === null
    || request.origin === `https://${lan.address}`;
  if (!isOwnOrigin) return false;
  return isSameToken(request.token ?? "", lan.token);
};

export type { LanAccess };
export default isLanRequest;
