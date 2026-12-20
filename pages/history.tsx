import { Link, useRouter } from "@void/react";
import { useMemo, useState } from "react";
import { fetch } from "void/client";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import type { Props } from "./history.server";
import { Nav } from "../src/components/nav";
import { AppOverlays } from "../src/components/app-overlays";
import { localDay, prettyDay, weekdayName } from "../src/lib/days";
import "./style.css";

type PlayStatus = "completed" | "played" | null;

export default function HistoryPage({ user, sites, games, plays }: Props) {
  const router = useRouter();
  const [revising, setRevising] = useState<string | null>(null); // `${gameId}:${day}`
  const [saveError, setSaveError] = useState(false);

  const gameById = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);
  const siteById = useMemo(() => new Map(sites.map((s) => [s.id, s])), [sites]);

  const days = useMemo(() => {
    const byDay = new Map<string, typeof plays>();
    for (const play of plays) {
      const list = byDay.get(play.day) ?? [];
      list.push(play);
      byDay.set(play.day, list);
    }
    return [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [plays]);

  const daySet = useMemo(() => new Set(plays.map((p) => p.day)), [plays]);
  const currentStreak = useMemo(() => computeStreak(daySet), [daySet]);
  const longestStreak = useMemo(() => computeLongest([...daySet]), [daySet]);
  const solvedTotal = plays.filter((p) => p.status === "completed").length;
  const activeDays = daySet.size;

  const ninetyDaysAgo = shift(localDay(), -89);
  const recentDays = days.filter(([day]) => day >= ninetyDaysAgo);

  async function setStatus(gameId: string, day: string, status: PlayStatus) {
    const key = `${gameId}:${day}`;
    setRevising(key);
    setSaveError(false);
    try {
      await fetch("/api/plays", { method: "PUT", body: { gameId, day, status } });
      await router.refresh();
    } catch {
      setSaveError(true);
    } finally {
      setRevising(null);
    }
  }

  return (
    <div className="app-shell">
      <AppOverlays />
      <Nav userName={user.name} />

      <main className="page-body">
        <section className="hero">
          <h1 className="hero-title">History</h1>
          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-num accent">{currentStreak}</span>
              <span className="hero-stat-label">current streak</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-num">{longestStreak}</span>
              <span className="hero-stat-label">best streak</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-num">{solvedTotal}</span>
              <span className="hero-stat-label">solved</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-num">{activeDays}</span>
              <span className="hero-stat-label">active days</span>
            </div>
          </div>
        </section>

        {saveError ? (
          <p className="form-alert save-error" role="alert">
            Couldn&apos;t save that. Try again.
          </p>
        ) : null}
        {plays.length === 0 ? (
          <section className="panel empty-panel">
            <h2 className="panel-title">Nothing logged yet</h2>
            <p className="panel-text">
              Once you start marking games on <Link href="/">Today</Link>, your play history shows
              up here.
            </p>
          </section>
        ) : recentDays.length === 0 ? (
          <section className="panel empty-panel">
            <h2 className="panel-title">Older plays only</h2>
            <p className="panel-text">
              Your last 90 days are quiet — older entries exist but aren&apos;t shown.
            </p>
          </section>
        ) : (
          <div className="history-list">
            {recentDays.map(([day, dayPlays]) => {
              const [y, m, d] = day.split("-").map(Number);
              const date = new Date(y, (m ?? 1) - 1, d);
              const dayOfMonth = date.getDate();
              const weekday = weekdayName(day);
              return (
                <section className="day-panel" key={day}>
                  <div className="day-rail" aria-hidden="true">
                    <span className="day-numeral">{dayOfMonth}</span>
                    <span className="day-rail-label">{day === localDay() ? "Today" : weekday}</span>
                  </div>
                  <div className="day-body">
                    <header className="day-meta">
                      <span className="day-date">{prettyDay(day)}</span>
                      <span className="day-tally">
                        {dayPlays.filter((p) => p.status === "completed").length} solved ·{" "}
                        {dayPlays.filter((p) => p.status === "played").length} played
                      </span>
                    </header>
                    <ul className="day-games">
                      {dayPlays.map((play) => {
                        const game = gameById.get(play.gameId);
                        const site = game ? siteById.get(game.siteId) : undefined;
                        const gameName = game?.name ?? "Removed game";
                        return (
                          <li className="history-row" key={play.id}>
                            <span className="history-game">
                              {game?.url ? (
                                <a href={game.url} target="_blank" rel="noreferrer">
                                  {gameName}
                                </a>
                              ) : (
                                gameName
                              )}
                            </span>
                            <span className="history-site">
                              {site && site.name !== "Other" ? site.name : ""}
                            </span>
                            <SegmentedControl
                              className="history-segment"
                              aria-label={`Mark ${gameName} on ${prettyDay(day)}`}
                              value={
                                play.status === "completed" ? "solved" : (play.status ?? "none")
                              }
                              onValueChange={(next) => {
                                void setStatus(
                                  play.gameId,
                                  play.day,
                                  next === "solved"
                                    ? "completed"
                                    : next === "played"
                                      ? "played"
                                      : null,
                                );
                              }}
                            >
                              <SegmentedControlIndicator />
                              <SegmentedControlItem value="solved">Solved</SegmentedControlItem>
                              <SegmentedControlItem value="played">Played</SegmentedControlItem>
                              <SegmentedControlItem value="none">Clear</SegmentedControlItem>
                            </SegmentedControl>
                            {revising === `${play.gameId}:${play.day}` ? (
                              <span className="row-pending" role="status">
                                Saving…
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

function shift(day: string, deltaDays: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, d);
  date.setDate(date.getDate() + deltaDays);
  return localDay(date);
}

function computeStreak(daySet: Set<string>): number {
  const today = localDay();
  let cursor = daySet.has(today) ? today : shift(today, -1);
  let streak = 0;
  while (daySet.has(cursor)) {
    streak += 1;
    cursor = shift(cursor, -1);
  }
  return streak;
}

function computeLongest(days: Array<string>): number {
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of sorted) {
    run = prev !== null && shift(prev, 1) === day ? run + 1 : 1;
    if (run > best) {
      best = run;
    }
    prev = day;
  }
  return best;
}
