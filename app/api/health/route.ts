import { connection } from "next/server";
import { checkFfmpeg } from "@/lib/server/checkFfmpeg";

const GET = async () => {
  await connection();
  return Response.json(await checkFfmpeg());
};

export { GET };
