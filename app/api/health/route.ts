import { connection } from "next/server";
import { checkFfmpeg } from "@/lib/server/checkFfmpeg";
import withLocalGuard from "@/lib/server/withLocalGuard";

const GET = withLocalGuard(async () => {
  await connection();
  return Response.json(await checkFfmpeg());
});

export { GET };
