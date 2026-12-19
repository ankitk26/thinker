import { Link, useRouter } from "@void/react";
import { useMemo, useState } from "react";
import { fetch } from "void/client";
import type { Props } from "./history.server";
import { Nav } from "../src/components/nav";
import { SproutPot } from "../src/components/sprout";
import { dayLabel, localDay, prettyDay } from "../src/lib/days";
import "./style.css";

export default function HistoryPage({ user, sites, games, plays }: Props) {
  const router = useRouter();
  const [revising, setRevising] = useState<string | null>(null); // `${gameId}:${day}`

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

  async function setStatus(gameId: string, day: string, status: "completed" | "played" | null) {
    const key = `${gameId}:${day}`;
    setRevising(key);
    try {
      await fetch("/api/plays", { method: "PUT", body: { gameId, day, status } });
      await router.refresh();
    } finally {
      setRevising(null);
    }
  }

  return (
    <div className="app-shell">
      <Nav userName={user.name}>
        <div className="page-head">
          <div>
            <h1 className="page-title">History</h1>
            <p className="page-sub">Every game you&apos;ve stamped, day by day.</p>
          </div>
          <div className="head-stats">
            <div className="stat-blob stat-streak" title="Days in a row with at least one game">
              <span className="stat-num">{currentStreak}</span>
              <span className="stat-label">current streak</span>
            </div>
            <div className="stat-blob" title="Your best run">
              <span className="stat-num">{longestStreak}</span>
              <span className="stat-label">best streak</span>
            </div>
            <div className="stat-blob" title="Games marked as solved, all time">
              <span className="stat-num">{solvedTotal}</span>
              <span className="stat-label">solved</span>
            </div>
            <div className="stat-blob" title="Days with at least one game">
              <span className="stat-num">{activeDays}</span>
              <span className="stat-label">active days</span>
            </div>
          </div>
        </div>
      </Nav>

      <main className="page-body">
        {plays.length === 0 ? (
          <section className="card empty-card">
            <SproutPot className="sprout-ill" />
            <h2>Nothing logged yet</h2>
            <p>
              Once you start stamping games on <Link href="/">Today</Link>, your play history will
              show up here.
            </p>
          </section>
        ) : recentDays.length === 0 ? (
          <section className="card empty-card">
            <h2>Older plays only</h2>
            <p>Your last 90 days are quiet — older entries exist but aren&apos;t shown.</p>
          </section>
        ) : (
          <div className="history-list">
            {recentDays.map(([day, dayPlays]) => (
              <section className="card day-card" key={day}>
                <header className="day-head">
                  <h2 className={day === localDay() ? "day-name is-today" : "day-name"}>
                    {dayLabel(day)}
                  </h2>
                  <span className="day-date">{prettyDay(day)}</span>
                  <div className="day-tally">
                    <span className="tally tally-solved">
                      {dayPlays.filter((p) => p.status === "completed").length} solved
                    </span>
                    <span className="tally tally-played">
                      {dayPlays.filter((p) => p.status === "played").length} played
                    </span>
                  </div>
                </header>
                <ul className="day-games">
                  {dayPlays.map((play) => {
                    const game = gameById.get(play.gameId);
                    const site = game ? siteById.get(game.siteId) : undefined;
                    const key = `${play.gameId}:${play.day}`;
                    return (
                      <li className="history-row" key={play.id}>
                        <span className="history-game">
                          {game?.url ? (
                            <a href={game.url} target="_blank" rel="noreferrer">
                              {game?.name ?? "Deleted game"}
                              <span className="ext-arrow" aria-hidden="true">
                                ↗
                              </span>
                            </a>
                          ) : (
                            (game?.name ?? "Deleted game")
                          )}
                        </span>
                        <span className="history-site">{site?.name}</span>
                        <div className="history-actions">
                          <span
                            className={`status-tag tag-${play.status === "played" ? "played" : "completed"}`}
                          >
                            {play.status === "completed" ? "Solved" : "Played"}
                          </span>
                          <button
                            type="button"
                            className="btn btn-ghost btn-tiny"
                            disabled={revising === key}
                            onClick={() => {
                              void setStatus(
                                play.gameId,
                                play.day,
                                play.status === "completed" ? "played" : "completed",
                              );
                            }}
                            title={
                              play.status === "completed" ? "Change to played" : "Change to solved"
                            }
                          >
                            {play.status === "completed" ? "→ played" : "→ solved"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-tiny btn-danger"
                            disabled={revising === key}
                            onClick={() => {
                              void setStatus(play.gameId, play.day, null);
                            }}
                            title="Remove this entry"
                          >
                            ✕
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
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
