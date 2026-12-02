import { cacheControl, getAllMatches, getAllMatchesStrict, getLiveMatches } from "@/lib/api";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const SAFE_SEGMENT = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ path?: string[] }> },
) {
  if (!rateLimit(request)) {
    return Response.json({ error: "rate_limited" }, { status: 429, headers: rateLimitHeaders() });
  }

  const { path } = await params;
  const segments = path ?? [];
  if (segments.length > 1 || (segments.length === 1 && !SAFE_SEGMENT.test(segments[0]))) {
    return Response.json({ error: "invalid_path" }, { status: 400 });
  }

  const key = segments[0] ?? "all";
  try {
    if (key === "all") {
      const matches = await getAllMatchesStrict();
      return Response.json(matches, { headers: { "cache-control": cacheControl() } });
    }
    if (key === "live") {
      const matches = await getLiveMatches();
      return Response.json(matches, { headers: { "cache-control": cacheControl() } });
    }

    const matches = await getAllMatches();
    return Response.json(matches.filter((m) => m.category === key), {
      headers: { "cache-control": cacheControl() },
    });
  } catch {
    return Response.json({ error: "upstream_unavailable" }, { status: 502 });
  }
}
