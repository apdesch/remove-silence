import errorResponse from "@/lib/errors/errorResponse";
import isLanRequest from "@/lib/security/isLanRequest";
import isLocalRequest from "@/lib/security/isLocalRequest";
import readCookie from "@/lib/security/readCookie";

import readLanAccess from "./readLanAccess";

type RouteHandler<Context> = (
  request: Request,
  context: Context,
) => Promise<Response>;

// The LAN token comes from the sign-in link, else from its cookie. The link
// wins: after dev:lan restarts, the phone still sends the old cookie with
// the new link, and the new link must replace it.
const readLanToken = (request: Request) => {
  const link = new URL(request.url).searchParams.get("lanToken");
  return link ?? readCookie(request.headers.get("cookie"), "lanToken");
};

const isAllowed = (request: Request) => {
  const { headers } = request;
  const origin = {
    host: headers.get("host"),
    origin: headers.get("origin"),
    fetchSite: headers.get("sec-fetch-site"),
  };
  if (isLocalRequest(origin)) return true;
  const token = readLanToken(request);
  return isLanRequest({ ...origin, token }, readLanAccess());
};

const withLocalGuard = <Context>(handler: RouteHandler<Context>) => {
  return async (request: Request, context: Context) => {
    if (!isAllowed(request)) return errorResponse("forbidden", 403);
    try {
      return await handler(request, context);
    } catch (error) {
      const { pathname } = new URL(request.url);
      console.error(`${request.method} ${pathname} failed`, error);
      return errorResponse("unexpected", 500);
    }
  };
};

export default withLocalGuard;
