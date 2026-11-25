import withLocalGuard from "@/lib/server/withLocalGuard";

// The link pnpm dev:lan prints. The guard has already checked its token;
// this keeps it in a cookie the page's own requests carry, then opens the
// app. Strict and HttpOnly, so other sites and scripts can't read or send
// it.
const GET = withLocalGuard(async (request: Request) => {
  const token = new URL(request.url).searchParams.get("lanToken");
  const headers = new Headers({ Location: "/" });
  const cookie = `lanToken=${token}; HttpOnly; SameSite=Strict; Path=/`;
  if (token) headers.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
});

export { GET };
