import { slugify } from "./format";
import type { Match, Sport, Stream } from "./types";

interface PpvSource {
  name: string;
  default?: boolean;
  type: string;
  data: string;
}

interface PpvSubstream {
  id: number;
  name: string;
  uri: string;
  source_tag?: string;
  locale?: string;
  sources?: PpvSource[];
}

export interface PpvStream {
  id: number;
  name: string;
  uri_name: string;
  category_name?: string;
  poster?: string;
  tag?: string;
  source_tag?: string;
  locale?: string;
  starts_at?: number;
  ends_at?: number;
  always_live?: boolean | number | string;
  viewers?: number | string;
  iframe?: string;
  substreams?: PpvSubstream[];
}

export interface PpvCategory {
  id: number;
  category: string;
  always_live?: boolean | number | string;
  streams?: PpvStream[];
}

export interface PpvStreamsResponse {
  success?: boolean;
  streams?: PpvCategory[];
}

export interface PpvStreamDetail {
  id: number;
  name: string;
  uri: string;
  poster?: string;
  source_tag?: string;
  locale?: string;
  start_timestamp?: number;
  end_timestamp?: number;
  viewers?: number | string;
  iframe?: string;
  m3u8?: string;
  sources?: PpvSource[];
  substreams?: PpvSubstream[];
}

export interface PpvStreamDetailResponse {
  success?: boolean;
  data?: PpvStreamDetail;
}

const EXCLUDED_CATEGORIES = new Set(["24-7-streams"]);

export function isAlwaysLive(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

function isExcludedCategory(name: string | undefined): boolean {
  return !!name && EXCLUDED_CATEGORIES.has(categoryId(name));
}

function categoryId(name: string): string {
  return slugify(name) || "other";
}

function matchId(stream: PpvStream): string {
  return slugify(stream.name) || slugify(stream.uri_name) || String(stream.id);
}

function matchDate(stream: PpvStream, now: number): number {
  if (isAlwaysLive(stream.always_live)) return now;
  const seconds = Number(stream.starts_at) || 0;
  return seconds > 0 ? seconds * 1000 : now;
}

function leagueName(stream: PpvStream, category: PpvCategory): string {
  const tag = stream.tag?.trim();
  if (!tag) return category.category;
  if (/^24\/7 channel$/i.test(tag)) return "24/7";
  return tag;
}

function displayTitle(name: string): string {
  return name.replace(/\bvs\.?(?=\s|$)/gi, "vs");
}

export function mapPpvSports(categories: PpvCategory[]): Sport[] {
  const seen = new Set<string>();
  const sports: Sport[] = [];
  for (const category of categories) {
    if (!category.category || isExcludedCategory(category.category)) continue;
    if (!(category.streams?.length ?? 0)) continue;
    const id = categoryId(category.category);
    if (seen.has(id)) continue;
    seen.add(id);
    sports.push({ id, name: category.category });
  }
  return sports;
}

export function mapPpvMatches(categories: PpvCategory[], now = Date.now()): Match[] {
  const seen = new Set<string>();
  const matches: Match[] = [];

  for (const category of categories) {
    if (isExcludedCategory(category.category)) continue;
    const fallbackCategory = categoryId(category.category);
    for (const stream of category.streams ?? []) {
      let id = matchId(stream);
      if (seen.has(id)) id = `${id}-${stream.id}`;
      seen.add(id);

      const always = isAlwaysLive(stream.always_live) || isAlwaysLive(category.always_live);
      const viewers = Number(stream.viewers) || 0;

      matches.push({
        id,
        title: displayTitle(stream.name),
        category: stream.category_name ? categoryId(stream.category_name) : fallbackCategory,
        league: leagueName(stream, category),
        date: matchDate(stream, now),
        poster: stream.poster,
        popular: always || viewers >= 100,
        alwaysLive: always,
        sources: [{ source: "ppv", id: stream.uri_name }],
      });
    }
  }

  return matches;
}

function embedUrl(source: PpvSource): string | null {
  const data = source.data?.trim();
  if (!data) return null;
  try {
    const url = new URL(data);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function isHd(tag: string | undefined): boolean {
  return /(^|\b)HD\b|1080|720/i.test(tag ?? "");
}

export function mapPpvStreams(detail: PpvStreamDetail): Stream[] {
  const candidates: Array<{ url: string; tag?: string; locale?: string; uri?: string }> = [];

  for (const source of detail.sources ?? []) {
    const url = embedUrl(source);
    if (url) candidates.push({ url, tag: detail.source_tag, locale: detail.locale, uri: detail.uri });
  }

  if (candidates.length === 0 && detail.iframe) {
    const url = embedUrl({ name: "player", type: "iframe", data: detail.iframe });
    if (url) candidates.push({ url, tag: detail.source_tag, locale: detail.locale, uri: detail.uri });
  }

  for (const sub of detail.substreams ?? []) {
    for (const source of sub.sources ?? []) {
      const url = embedUrl(source);
      if (url) candidates.push({ url, tag: sub.source_tag, locale: sub.locale, uri: sub.uri });
    }
  }

  const seen = new Set<string>();
  const streams: Stream[] = [];
  for (const candidate of candidates) {
    if (seen.has(candidate.url)) continue;
    seen.add(candidate.url);
    streams.push({
      id: candidate.uri || `${detail.uri}-${streams.length + 1}`,
      streamNo: streams.length + 1,
      language: (candidate.locale || "en").toUpperCase(),
      hd: isHd(candidate.tag),
      embedUrl: candidate.url,
      source: "ppv",
      viewers: Number(detail.viewers) || 0,
    });
  }

  return streams;
}
