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
      fetchSite: headers.get("sec-fetch-site")
    });
    const forbidden = { status: 403 };
    if (!isAllowed) return Response.json({ error: "forbidden" }, forbidden);
    return handler(request, context);
  };
};

export default withLocalGuard;
