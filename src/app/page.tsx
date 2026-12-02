"use client";

import { Carousel } from "@/components/carousel";
import { MatchCard } from "@/components/match-card";
import { SectionHeader } from "@/components/section-header";
import { RailSkeleton, TextSkeleton } from "@/components/skeleton";
import { categoryName, sortSports } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";
import { useMatchesData } from "@/lib/use-matches-data";
import type { Match } from "@/lib/types";

const slideClass =
  "min-w-0 shrink-0 basis-[calc(50%-0.5rem)] md:basis-[calc(42%-0.5rem)] lg:basis-[calc(31%-0.5rem)] xl:basis-[calc(23.5%-0.5rem)]";

function CardRail({ matches, live }: { matches: Match[]; live: Match[] }) {
  const liveIds = new Set(live.map((m) => m.id));
  return (
    <Carousel>
      {matches.map((m) => (
        <div key={`${m.id}-${m.date}`} className={slideClass}>
          <MatchCard match={m} live={liveIds.has(m.id)} />
        </div>
      ))}
    </Carousel>
  );
}

export default function HomePage() {
  const { sports, matches, live, loading } = useMatchesData();

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-screen-2xl space-y-6 px-3 py-8 sm:px-4 lg:px-6">
        <div className="space-y-3">
          <TextSkeleton className="h-6 w-40" />
          <RailSkeleton count={4} />
        </div>
        <div className="space-y-3">
          <TextSkeleton className="h-6 w-40" />
          <RailSkeleton count={4} />
        </div>
        <div className="space-y-3">
          <TextSkeleton className="h-6 w-40" />
          <RailSkeleton count={4} />
        </div>
      </div>
    );
  }

  const byCategory = sortSports(sports)
    .map((s) => ({ sport: s, matches: matches.filter((m) => m.category === s.id) }))
    .filter((group) => group.matches.length > 0);

  const popularLive = live.filter((m) => !m.alwaysLive);

  return (
    <div className="mx-auto w-full max-w-screen-2xl px-3 py-8 sm:px-4 lg:px-6">
      <h1 className="sr-only">{SITE_NAME} — Watch Live Sports Online Free</h1>
      <div className="space-y-5 pb-4">
        <section>
          <SectionHeader
            title="Live Now"
            href="/schedule"
          />
          {popularLive.length > 0 ? (
            <CardRail matches={popularLive} live={live} />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No live matches right now.
            </p>
          )}
        </section>

        {byCategory.map((group) => (
          <section key={group.sport.id}>
            <SectionHeader
              title={categoryName(group.sport.id)}
              href={`/schedule?sport=${group.sport.id}`}
            />
            <CardRail matches={group.matches} live={live} />
          </section>
        ))}
      </div>

      {matches.length === 0 && (
        <p className="py-20 text-center text-muted-foreground">
          No matches are available right now. Please try again later.
        </p>
      )}
    </div>
  );
}