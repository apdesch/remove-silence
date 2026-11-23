import errorResponse from "@/lib/errors/errorResponse";
import isLocalRequest from "@/lib/security/isLocalRequest";

type RouteHandler<Context> = (
  request: Request,
  context: Context
) => Promise<Response>;

const withLocalGuard = <Context>(handler: RouteHandler<Context>) => {
  return async (request: Request, context: Context) => {
    const { headers } = request;
    const isAllowed = isLocalRequest({
      host: headers.get("host"),
      origin: headers.get("origin"),
      fetchSite: headers.get("sec-fetch-site"),
    });
    if (!isAllowed) return errorResponse("forbidden", 403);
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
