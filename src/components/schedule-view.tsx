"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { MatchCard } from "@/components/match-card";
import { useMountTime } from "@/components/use-is-client";
import { CardSkeleton, TextSkeleton } from "@/components/skeleton";
import { categoryName, sortSports } from "@/lib/format";
import type { Match } from "@/lib/types";
import { useMatchesData } from "@/lib/use-matches-data";
import { cn } from "@/lib/utils";

function startOfToday(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function ScheduleView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { sports, matches, live, loading } = useMatchesData();
  const urlSport = searchParams.get("sport");
  const sport = urlSport && sports.some((s) => s.id === urlSport) ? urlSport : "all";
  const mountTime = useMountTime();

  const liveIds = useMemo(() => new Set(live.map((m) => m.id)), [live]);

  function changeSport(value: string) {
    router.replace(value === "all" ? "/schedule" : `/schedule?sport=${value}`, {
      scroll: false,
    });
  }

  const filtered = useMemo(() => {
    const cutoff = mountTime === null ? null : startOfToday(mountTime);
    return matches
      .filter((m) => (cutoff === null ? true : m.date >= cutoff))
      .filter((m) => (sport === "all" ? true : m.category === sport))
      .sort((a, b) => a.date - b.date);
  }, [matches, sport, mountTime]);

  const leagueGroups = useMemo(() => {
    if (sport === "all") return [];
    const map = new Map<string, Match[]>();
    for (const m of filtered) {
      const key = m.league?.trim() || categoryName(m.category);
      const list = map.get(key) ?? [];
      list.push(m);
      map.set(key, list);
    }
    return Array.from(map.entries())
      .map(([league, items]) => ({
        league,
        matches: items.sort((a, b) => {
          const aAlways = a.alwaysLive ? 1 : 0;
          const bAlways = b.alwaysLive ? 1 : 0;
          if (aAlways !== bAlways) return aAlways - bAlways;
          const aLive = liveIds.has(a.id) ? 1 : 0;
          const bLive = liveIds.has(b.id) ? 1 : 0;
          if (aLive !== bLive) return bLive - aLive;
          return a.date - b.date;
        }),
      }))
      .sort((a, b) => {
        const aHasLive = a.matches.some((m) => liveIds.has(m.id) && !m.alwaysLive) ? 1 : 0;
        const bHasLive = b.matches.some((m) => liveIds.has(m.id) && !m.alwaysLive) ? 1 : 0;
        if (aHasLive !== bHasLive) return bHasLive - aHasLive;
        return a.matches[0].date - b.matches[0].date;
      });
  }, [filtered, sport, liveIds]);

  const showFlat = sport === "all";
  const flatMatches = useMemo(() => {
    if (!showFlat) return [];
    return [...filtered].sort((a, b) => {
      const aAlways = a.alwaysLive ? 1 : 0;
      const bAlways = b.alwaysLive ? 1 : 0;
      if (aAlways !== bAlways) return aAlways - bAlways;

      const aLive = liveIds.has(a.id) ? 1 : 0;
      const bLive = liveIds.has(b.id) ? 1 : 0;
      if (aLive !== bLive) return bLive - aLive;
      return a.date - b.date;
    });
  }, [filtered, showFlat, liveIds]);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <TextSkeleton key={i} className="h-9 w-24" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <TextSkeleton className="h-8 w-48" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="-mx-3 overflow-x-auto px-3 [scrollbar-width:none] sm:-mx-4 sm:px-4 lg:-mx-6 lg:px-6 [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max min-w-full items-center gap-2">
            {[
              { value: "all", label: "All Sports" },
              ...sortSports(sports).map((s) => ({ value: s.id, label: categoryName(s.id) })),
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => changeSport(option.value)}
                aria-pressed={sport === option.value}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                  sport === option.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary/40 text-muted-foreground hover:border-white/15 hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {showFlat ? (
        flatMatches.length === 0 ? (
          <p className="py-20 text-center text-muted-foreground">No matches match your filters.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {flatMatches.map((m) => (
              <MatchCard key={`${m.id}-${m.date}`} match={m} live={liveIds.has(m.id)} />
            ))}
          </div>
        )
      ) : leagueGroups.length === 0 ? (
        <p className="py-20 text-center text-muted-foreground">No matches match your filters.</p>
      ) : (
        leagueGroups.map((group) => (
          <section key={group.league} className="space-y-4">
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {group.league}
            </h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
              {group.matches.map((m) => (
                <MatchCard key={`${m.id}-${m.date}`} match={m} live={liveIds.has(m.id)} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
