type RequestOrigin = Readonly<{
  host: string | null;
  origin: string | null;
  fetchSite: string | null;
}>;

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]"]);

const parseHost = (host: string) => {
  try {
    return new URL(`http://${host}`);
  } catch {
    return null;
  }
};

const parseOrigin = (origin: string) => {
  try {
    return new URL(origin);
  } catch {
    return null;
  }
};

const isLocalOrigin = (origin: string, host: string) => {
  const parsed = parseOrigin(origin);
  if (!parsed || !LOCAL_HOSTNAMES.has(parsed.hostname)) return false;
  return parsed.host === host;
};

const isLocalRequest = ({ host, origin, fetchSite }: RequestOrigin) => {
  const hostUrl = host ? parseHost(host) : null;
  const isLocalHost = hostUrl !== null && LOCAL_HOSTNAMES.has(hostUrl.hostname);
  if (!host || !isLocalHost) return false;
  if (fetchSite === "cross-site") return false;
  return origin === null || isLocalOrigin(origin, host);
};

export default isLocalRequest;
