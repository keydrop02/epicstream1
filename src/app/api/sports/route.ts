import { cacheControl, getSports } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET() {
  const sports = await getSports();
  return Response.json(sports, {
    headers: { "cache-control": cacheControl() },
  });
}
