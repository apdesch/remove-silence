import withLocalGuard from "@/lib/server/withLocalGuard";

// Thirty days: without an expiry Safari drops the cookie whenever it
// quits, signing the phone out. Each dev:lan run makes a new token anyway,
// which makes the old cookie useless.
const cookieOptions =
  "HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=2592000";

// The link pnpm dev:lan prints. The guard has already checked its token;
// this keeps it in a cookie the page's own requests carry, then opens the
// app. Strict, HttpOnly and Secure, so other sites and scripts can't read
// or send it, and it never travels without HTTPS.
const GET = withLocalGuard(async (request: Request) => {
  const token = new URL(request.url).searchParams.get("lanToken");
  const headers = new Headers({ Location: "/" });
  const cookie = `lanToken=${token}; ${cookieOptions}`;
  if (token) headers.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
});

export { GET };
