import { Link, useRouter } from "@void/react";
import { useMemo, useState } from "react";
import { fetch } from "void/client";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import { GameController } from "@phosphor-icons/react";
import type { Props } from "./index.server";
import { Nav } from "../src/components/nav";
import { AppOverlays } from "../src/components/app-overlays";
import { toaster } from "../src/components/overlays";
import { localDay, longDate } from "../src/lib/days";
import "./style.css";

type PlayStatus = "completed" | "played" | null;

export default function TodayPage({ user, sites, games, plays }: Props) {
  const router = useRouter();
  const today = localDay();
  const [overrides, setOverrides] = useState<Record<string, PlayStatus>>({});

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

  async function setPlay(gameId: string, gameName: string, status: PlayStatus) {
    setOverrides((o) => ({ ...o, [gameId]: status }));
    try {
      await fetch("/api/plays", { method: "PUT", body: { gameId, day: today, status } });
      await router.refresh();
      setOverrides((o) => {
        const next = { ...o };
        delete next[gameId];
        return next;
      });
      if (status === "completed") {
        toaster.success(`${gameName} is done.`);
      } else {
        toaster(`${gameName} played, not solved.`);
      }
    } catch {
      setOverrides((o) => {
        const next = { ...o };
        delete next[gameId];
        return next;
      });
      toaster.error("Couldn't save that. Try again.");
    }
  }

  const doneToday = games.filter((g) => statusFor(g.id) === "completed").length;
  const total = games.length;
  const allDone = total > 0 && doneToday === total;

  const daySet = useMemo(() => new Set(plays.map((p) => p.day)), [plays]);
  const streak = useMemo(() => computeStreak(daySet), [daySet]);

  const [dateLabel] = useState(() => longDate(new Date()));

  return (
    <div className="app-shell">
      <AppOverlays />
      <Nav userName={user.name} />

      <main className="page-body">
        <section className="hero">
          <p className="hero-kicker">{dateLabel}</p>
          <h1 className="hero-title">{allDone ? "All done" : "Today"}</h1>
          <div className="hero-stats">
            <div className="hero-stat">
              <span className="hero-stat-num accent">
                {doneToday}
                <span className="hero-stat-of">/{total}</span>
              </span>
              <span className="hero-stat-label">done</span>
            </div>
            <div className="hero-stat">
              <span className="hero-stat-num">{streak}</span>
              <span className="hero-stat-label">day streak</span>
            </div>
          </div>
        </section>

        {games.length === 0 ? (
          <section className="panel empty-panel">
            <h2 className="panel-title">Nothing to play yet</h2>
            <p className="panel-text">
              Add the games you play — like Wordle or Bandle — then come back each day and check
              them off.
            </p>
            <Link href="/manage" className="btn" data-variant="solid">
              Add your first game
            </Link>
          </section>
        ) : (
          <ul className="game-list">
            {games.map((game) => {
              const status = statusFor(game.id);
              const done = status === "completed";
              return (
                <li className="game-row" key={game.id}>
                  <Checkbox
                    className="done-toggle"
                    aria-label={`Mark ${game.name} as done`}
                    checked={done}
                    onCheckedChange={(next) => {
                      // Checked = played and won. Unchecked = played but failed; the play still counts.
                      void setPlay(game.id, game.name, next === true ? "completed" : "played");
                    }}
                  >
                    <CheckboxIndicator />
                  </Checkbox>
                  <span className="game-meta">
                    <button
                      type="button"
                      className="game-name"
                      aria-pressed={done}
                      onClick={() => {
                        void setPlay(game.id, game.name, done ? null : "completed");
                      }}
                    >
                      {game.name}
                    </button>
                  </span>
                  {game.url ? (
                    <a
                      className="btn play-now"
                      href={game.url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Play ${game.name} now`}
                    >
                      <GameController weight="regular" size={14} />
                      Play now
                    </a>
                  ) : (
                    <span className="play-now play-now-empty" aria-hidden="true" />
                  )}
                </li>
              );
            })}
          </ul>
        )}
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
    cursor = shiftDay(cursor, -1);
  }
  return streak;
}

function shiftDay(day: string, deltaDays: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, (m ?? 1) - 1, d);
  date.setDate(date.getDate() + deltaDays);
  return localDay(date);
}
