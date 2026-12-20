import { Link, useRouter } from "@void/react";
import { useMemo, useState } from "react";
import { fetch } from "void/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Props } from "./history.server";
import { Nav } from "../src/components/nav";
import { AppOverlays } from "../src/components/app-overlays";
import { localDay, prettyDay } from "../src/lib/days";
import "./style.css";

type PlayStatus = "completed" | "played" | null;

export default function HistoryPage({ user, games, plays }: Props) {
  const router = useRouter();
  const [revising, setRevising] = useState<string | null>(null); // `${gameId}:${day}`
  const [saveError, setSaveError] = useState(false);

  const gameById = useMemo(() => new Map(games.map((g) => [g.id, g])), [games]);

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
    <div className="min-h-svh bg-background text-foreground">
      <AppOverlays />
      <Nav userName={user.name} />

      <main className="mx-auto w-full max-w-3xl px-4 pb-16">
        <section className="flex flex-col gap-3 py-10">
          <h1 className="font-heading text-3xl font-bold uppercase tracking-tight">History</h1>
          <div className="flex flex-wrap gap-2">
            <Badge>{currentStreak} current streak</Badge>
            <Badge variant="secondary">{longestStreak} best streak</Badge>
            <Badge variant="secondary">{solvedTotal} solved</Badge>
            <Badge variant="secondary">{activeDays} active days</Badge>
          </div>
        </section>

        {saveError && (
          <p className="mb-4 text-sm text-destructive" role="alert">
            Couldn&apos;t save that. Try again.
          </p>
        )}

        {plays.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Nothing logged yet</EmptyTitle>
              <EmptyDescription>
                Once you start marking games on <Link href="/">Today</Link>, your play history shows
                up here.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : recentDays.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Older plays only</EmptyTitle>
              <EmptyDescription>
                Your last 90 days are quiet — older entries exist but aren&apos;t shown.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex flex-col gap-4">
            {recentDays.map(([day, dayPlays]) => {
              const solved = dayPlays.filter((p) => p.status === "completed").length;
              const played = dayPlays.filter((p) => p.status === "played").length;

              return (
                <Card key={day}>
                  <CardHeader className="border-b">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <CardTitle className="text-base">{prettyDay(day)}</CardTitle>
                      <CardDescription>
                        {solved} solved · {played} played
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <ul className="divide-y">
                      {dayPlays.map((play) => {
                        const game = gameById.get(play.gameId);
                        const gameName = game?.name ?? "Removed game";

                        return (
                          <li className="flex flex-wrap items-center gap-3 p-4" key={play.id}>
                            <span className="min-w-32 flex-1 truncate font-medium">
                              {game?.url ? (
                                <a
                                  href={game.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline"
                                >
                                  {gameName}
                                </a>
                              ) : (
                                gameName
                              )}
                            </span>
                            <ToggleGroup
                              className="ml-auto"
                              aria-label={`Mark ${gameName} on ${prettyDay(day)}`}
                              value={
                                play.status === "completed" ? ["solved"] : [play.status ?? "none"]
                              }
                              onValueChange={(next) => {
                                const value = next[0];
                                void setStatus(
                                  play.gameId,
                                  play.day,
                                  value === "solved"
                                    ? "completed"
                                    : value === "played"
                                      ? "played"
                                      : null,
                                );
                              }}
                              variant="outline"
                              size="sm"
                            >
                              <ToggleGroupItem value="solved">Solved</ToggleGroupItem>
                              <ToggleGroupItem value="played">Played</ToggleGroupItem>
                              <ToggleGroupItem value="none">Clear</ToggleGroupItem>
                            </ToggleGroup>
                            {revising === `${play.gameId}:${play.day}` && (
                              <span className="text-xs text-muted-foreground" role="status">
                                Saving…
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </CardContent>
                </Card>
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
