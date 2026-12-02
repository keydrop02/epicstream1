import Link from "next/link";
import { CardTime } from "@/components/card-countdown";
import { LocalTime } from "@/components/local-time";
import { categoryName, isLive as computeIsLive, matchSlug, posterUrl } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";
import type { Match } from "@/lib/types";
import { cn } from "@/lib/utils";

export function MatchCard({
  match,
  live,
  className,
}: {
  match: Match;
  live?: boolean;
  className?: string;
}) {
  const isAlwaysLive = match.alwaysLive === true;
  const isLiveMatch = isAlwaysLive || (live ?? computeIsLive(match.date));
  const league = match.league?.trim() || categoryName(match.category);

  return (
    <Link
      href={`/watch/${matchSlug(match)}`}
      aria-label={`${match.title} — ${league}`}
      className={cn("group block", className)}
    >
      <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-secondary transition-colors group-hover:border-white/20">
        {match.poster ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={posterUrl(match.poster)}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-secondary to-card">
            <span className="text-2xl font-bold tracking-tight text-muted-foreground/40 sm:text-4xl">
              {SITE_NAME}
            </span>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-end gap-2 p-3">
          {!isAlwaysLive && isLiveMatch ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-red-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden />
              Live
            </span>
          ) : isAlwaysLive ? null : (
            <CardTime
              to={match.date}
              className="inline-flex h-6 min-w-[5.5rem] items-center justify-center rounded-full border border-white/10 bg-background/45 px-2 text-center text-[10px] font-semibold uppercase tracking-wider text-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl backdrop-saturate-150"
              countdownClassName="inline-flex h-6 min-w-[5.5rem] items-center justify-center rounded-full border border-white/10 bg-background/45 px-2 text-center font-mono text-[10px] font-bold leading-none tracking-wider text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl backdrop-saturate-150"
            />
          )}
        </div>
      </div>

      <div className="pt-2">
        <p className="line-clamp-1 text-base font-bold leading-snug text-foreground">
          {match.title}
        </p>
        <p className="mt-0.5 truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
          {league}
        </p>

      </div>
    </Link>
  );
}
