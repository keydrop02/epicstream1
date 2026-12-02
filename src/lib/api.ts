import { cache } from "react";
import { isLive } from "./format";
import {
  mapPpvMatches,
  mapPpvSports,
  mapPpvStreams,
  type PpvCategory,
  type PpvStreamDetailResponse,
  type PpvStreamsResponse,
} from "./ppv";
import type { Match, Sport, Stream } from "./types";

// PPV upstream origin. Endpoints are requested under /api (e.g. https://api.ppv.st/api/streams).
// Accepts either the origin or the full API root (https://api.ppv.st/api).
const configuredApiBase = process.env.STREAMED_API ?? "https://api.ppv.st/api";
export const API_BASE = configuredApiBase.replace(/\/+$/, "").replace(/\/api$/, "");

const PPV_SOURCE = "ppv";

export const REVALIDATE = Math.max(1, Number(process.env.STREAMED_REVALIDATE ?? 30) || 30);

export function cacheControl(seconds = REVALIDATE): string {
  return `public, s-maxage=${seconds}, stale-while-revalidate=${seconds * 2}`;
}

export class UpstreamError extends Error {
  constructor(message = "upstream unavailable") {
    super(message);
    this.name = "UpstreamError";
  }
}

async function fetchWithRetry(
  path: string,
  attempts = 4,
  timeoutMs = 15000,
): Promise<Response | null> {
  const url = `${API_BASE}${path}`;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return res;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250 * (i + 1)));
  }
  return null;
}

async function getJson<T>(path: string, attempts = 4, timeoutMs = 15000): Promise<T | null> {
  const res = await fetchWithRetry(path, attempts, timeoutMs);
  if (!res) return null;
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const getPpvCategories = cache(async (): Promise<PpvCategory[] | null> => {
  const data = await getJson<PpvStreamsResponse>("/api/streams", 3, 12000);
  if (!data || data.success === false || !Array.isArray(data.streams)) return null;
  return data.streams;
});

export const getSports = cache(async (): Promise<Sport[]> => {
  const categories = await getPpvCategories();
  return categories ? mapPpvSports(categories) : [];
});

export const getAllMatches = cache(async (): Promise<Match[]> => {
  const categories = await getPpvCategories();
  return categories ? mapPpvMatches(categories) : [];
});

export const getAllMatchesStrict = cache(async (): Promise<Match[]> => {
  const categories = await getPpvCategories();
  if (categories === null) throw new UpstreamError();
  return mapPpvMatches(categories);
});

export const getLiveMatches = cache(async (): Promise<Match[]> => {
  const matches = await getAllMatchesStrict();
  return matches.filter((m) => m.alwaysLive || isLive(m.date));
});

export const getMatchStreams = cache(async (source: string, id: string): Promise<Stream[]> => {
  if (source !== PPV_SOURCE) return [];
  const path = id
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  if (!path) return [];

  const detail = await getJson<PpvStreamDetailResponse>(`/api/streams/${path}`, 2, 12000);
  if (!detail || detail.success === false || !detail.data) return [];
  return mapPpvStreams(detail.data);
});

export const getMatchById = cache(async (id: string): Promise<Match | null> => {
  const matches = await getAllMatches();
  return matches.find((m) => m.id === id) ?? null;
});

export const getStreamsForMatch = cache(
  async (match: Match): Promise<Array<{ source: string; streams: Stream[] }>> => {
    const groups = await Promise.all(
      match.sources.map(async (s) => ({
        source: s.source,
        streams: await getMatchStreams(s.source, s.id),
      })),
    );
    return groups.filter((g) => g.streams.length > 0);
  },
);
