import { Link, useRouter } from "@void/react";
import { useMemo, useState } from "react";
import { fetch } from "void/client";
import type { Props } from "./index.server";
import { Nav } from "../src/components/nav";
import { SproutPot } from "../src/components/sprout";
import { localDay, shiftDay } from "../src/lib/days";
import "./style.css";

type PlayStatus = "completed" | "played" | null;

export default function TodayPage({ user, sites, games, plays }: Props) {
  const router = useRouter();
  const today = localDay();
  const [overrides, setOverrides] = useState<Record<string, PlayStatus>>({});
  const [failed, setFailed] = useState(false);

  const statusByGame = useMemo(() => {
    const map = new Map<string, PlayStatus>();
    for (const play of plays) {
      if (play.day === today) {
        map.set(play.gameId, play.status);
      }
    }
    return map;
  }, [plays, today]);

  function statusFor(gameId: string): PlayStatus {
    return overrides[gameId] ?? statusByGame.get(gameId) ?? null;
  }

  async function setPlay(gameId: string, status: PlayStatus) {
    const previous = statusFor(gameId);
    setOverrides((o) => ({ ...o, [gameId]: status }));
    setFailed(false);
    try {
      await fetch("/api/plays", { method: "PUT", body: { gameId, day: today, status } });
      await router.refresh();
      setOverrides((o) => {
        const next = { ...o };
        delete next[gameId];
        return next;
      });
    } catch {
      setOverrides((o) => {
        const next = { ...o };
        delete next[gameId];
        return next;
      });
      setFailed(true);
      void previous;
    }
  }

  const completedToday = games.filter((g) => statusFor(g.id) === "completed").length;
  const playedToday = games.filter((g) => statusFor(g.id) === "played").length;

  const daySet = useMemo(() => new Set(plays.map((p) => p.day)), [plays]);
  const streak = useMemo(() => computeStreak(daySet), [daySet]);

  const [todayLabel] = useState(() =>
    new Date().toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
    }),
  );

  return (
    <div className="app-shell">
      <Nav userName={user.name}>
        <div className="page-head">
          <div>
            <h1 className="page-title">Today&apos;s puzzles</h1>
            <p className="page-sub">{todayLabel}</p>
          </div>
          <div className="head-stats">
            <div className="stat-blob stat-streak" title="Days in a row with at least one game">
              <span className="stat-num">{streak}</span>
              <span className="stat-label">day streak</span>
            </div>
            <div className="stat-blob" title="Games completed today">
              <span className="stat-num">
                {completedToday}
                <span className="stat-of">/{games.length}</span>
              </span>
              <span className="stat-label">solved</span>
            </div>
            {playedToday > 0 ? (
              <div className="stat-blob stat-played" title="Played but not solved today">
                <span className="stat-num">{playedToday}</span>
                <span className="stat-label">played</span>
              </div>
            ) : null}
          </div>
        </div>
      </Nav>

      <main className="page-body">
        {failed ? (
          <p className="form-alert" role="alert">
            Something went wrong saving that mark. Try again.
          </p>
        ) : null}

        {sites.length === 0 ? (
          <section className="card empty-card">
            <SproutPot className="sprout-ill" />
            <h2>No game sites yet</h2>
            <p>
              Add the websites you play on — like New York Times Games or Bandle — then list the
              games on each one.
            </p>
            <Link href="/manage" className="btn btn-primary">
              Add your first site
            </Link>
          </section>
        ) : (
          <div className="site-list">
            {sites.map((site) => {
              const siteGames = games.filter((g) => g.siteId === site.id);
              return (
                <section className="card site-card" key={site.id}>
                  <header className="site-head">
                    <h2 className="site-name">
                      {site.url ? (
                        <a href={site.url} target="_blank" rel="noreferrer">
                          {site.name}
                          <span className="ext-arrow" aria-hidden="true">
                            ↗
                          </span>
                        </a>
                      ) : (
                        site.name
                      )}
                    </h2>
                    <Link href="/manage" className="site-edit-link">
                      Edit
                    </Link>
                  </header>

                  {siteGames.length === 0 ? (
                    <p className="site-empty">
                      No games here yet. <Link href="/manage">Add one</Link>.
                    </p>
                  ) : (
                    <ul className="game-list">
                      {siteGames.map((game) => {
                        const status = statusFor(game.id);
                        const gameBody = (
                          <>
                            <span className="game-name">{game.name}</span>
                            {game.url ? (
                              <span className="ext-arrow game-ext" aria-hidden="true">
                                ↗
                              </span>
                            ) : null}
                          </>
                        );
                        return (
                          <li className={`game-row status-${status ?? "none"}`} key={game.id}>
                            {game.url ? (
                              <a
                                className="game-link"
                                href={game.url}
                                target="_blank"
                                rel="noreferrer"
                              >
                                {gameBody}
                              </a>
                            ) : (
                              <span className="game-link">{gameBody}</span>
                            )}
                            <div className="game-actions">
                              <span className={`status-tag tag-${status ?? "none"}`}>
                                {status === "completed"
                                  ? "Solved"
                                  : status === "played"
                                    ? "Played"
                                    : ""}
                              </span>
                              <button
                                type="button"
                                className={`mark-btn mark-played ${status === "played" ? "is-on" : ""}`}
                                aria-pressed={status === "played"}
                                title={
                                  status === "played"
                                    ? "Unmark: didn't play today"
                                    : "I played it today (but didn't solve it)"
                                }
                                onClick={() => {
                                  void setPlay(game.id, status === "played" ? null : "played");
                                }}
                              >
                                <svg viewBox="0 0 20 20" aria-hidden="true">
                                  <path
                                    d="M15.5 4.5C9.5 4 5.5 8 6 15C12.5 15.5 16 11 15.5 4.5Z"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </button>
                              <button
                                type="button"
                                className={`mark-btn mark-solved ${status === "completed" ? "is-on" : ""}`}
                                aria-pressed={status === "completed"}
                                title={
                                  status === "completed"
                                    ? "Unmark: didn't solve today"
                                    : "I solved it today!"
                                }
                                onClick={() => {
                                  void setPlay(
                                    game.id,
                                    status === "completed" ? null : "completed",
                                  );
                                }}
                              >
                                <svg viewBox="0 0 20 20" aria-hidden="true">
                                  <path
                                    d="M4.5 10.5L8.5 14.5L15.5 5.5"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}

        <p className="page-foot">
          Play the games on their own websites, then come back and stamp them. Your history is saved
          in <Link href="/history">History</Link>.
        </p>
      </main>
    </div>
  );
}

function computeStreak(daySet: Set<string>): number {
  const today = localDay();
  let cursor = daySet.has(today) ? today : shiftDay(today, -1);
  let streak = 0;
  while (daySet.has(cursor)) {
    streak += 1;
    const [y, m, d] = cursor.split("-").map(Number);
    const date = new Date(y, (m ?? 1) - 1, d);
    date.setDate(date.getDate() - 1);
    cursor = localDay(date);
  }
  return streak;
}
