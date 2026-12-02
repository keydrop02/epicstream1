"use client";

import { useSyncExternalStore } from "react";

const DAY_MS = 24 * 60 * 60 * 1000;

function subscribe(callback: () => void) {
  const id = setInterval(callback, 1000);
  return () => clearInterval(id);
}

function getSnapshot(): number | null {
  return Math.floor(Date.now() / 1000) * 1000;
}

function getServerSnapshot(): number | null {
  return null;
}

function formatCountdown(diff: number): string {
  const total = Math.max(0, Math.floor(diff / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (h > 0) return `${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  return `${pad(m)}m ${pad(s)}s`;
}

function formatDayTime(ts: number): string {
  return new Date(ts)
    .toLocaleString(undefined, {
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
    .replace(",", "");
}

export function CardTime({
  to,
  className,
  countdownClassName,
}: {
  to: number;
  className?: string;
  countdownClassName?: string;
}) {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (now === null) {
    return <span className={className}>--:--</span>;
  }

  const diff = to - now;
  if (diff > 0 && diff <= DAY_MS) {
    return (
      <span className={countdownClassName ?? className} aria-label={`Starts in ${formatCountdown(diff)}`}>
        {formatCountdown(diff)}
      </span>
    );
  }

  return <span className={className}>{formatDayTime(to)}</span>;
}
