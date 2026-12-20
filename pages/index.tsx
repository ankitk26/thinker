import { Link, useRouter } from "@void/react";
import { useMemo, useState } from "react";
import { fetch } from "void/client";
import { Check, GameController, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Props } from "./index.server";
import { Nav } from "../src/components/nav";
import { AppOverlays } from "../src/components/app-overlays";
import { localDay, longDate } from "../src/lib/days";
import "./style.css";

type PlayStatus = "completed" | "played" | null;

export default function TodayPage({ user, games, plays }: Props) {
  const router = useRouter();
  const today = localDay();
  const [overrides, setOverrides] = useState<Record<string, PlayStatus>>({});
  const [saveError, setSaveError] = useState(false);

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
    setOverrides((o) => ({ ...o, [gameId]: status }));
    setSaveError(false);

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
      setSaveError(true);
    }
  }

  const doneToday = games.filter((g) => statusFor(g.id) === "completed").length;
  const total = games.length;
  const allDone = total > 0 && doneToday === total;

  const daySet = useMemo(() => new Set(plays.map((p) => p.day)), [plays]);
  const streak = useMemo(() => computeStreak(daySet), [daySet]);

  const [dateLabel] = useState(() => longDate(new Date()));

  return (
    <div className="min-h-svh bg-background text-foreground">
      <AppOverlays />
      <Nav userName={user.name} />

      <main className="mx-auto w-full max-w-3xl px-4 pb-16">
        <section className="flex flex-col gap-2 py-10">
          <p className="text-xs text-muted-foreground">{dateLabel}</p>
          <h1 className="font-heading text-3xl font-bold uppercase tracking-tight">
            {allDone ? "All done" : "Today"}
          </h1>
          <div className="flex gap-6 pt-2">
            <div className="flex flex-col gap-1">
              <span className="text-2xl font-bold tabular-nums text-primary">
                {doneToday}
                <span className="text-sm text-muted-foreground">/{total}</span>
              </span>
              <span className="text-xs text-muted-foreground">done</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-2xl font-bold tabular-nums">{streak}</span>
              <span className="text-xs text-muted-foreground">day streak</span>
            </div>
          </div>
        </section>

        {saveError && (
          <p className="mb-4 text-sm text-destructive" role="alert">
            Couldn&apos;t save that. Try again.
          </p>
        )}

        {games.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <GameController />
              </EmptyMedia>
              <EmptyTitle>Nothing to play yet</EmptyTitle>
              <EmptyDescription>
                Add the games you play — like Wordle or Bandle — then come back each day and mark
                them.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button render={<Link href="/manage" />}>Add your first game</Button>
            </EmptyContent>
          </Empty>
        ) : (
          <Card>
            <CardContent className="p-0">
              <ul className="divide-y">
                {games.map((game) => {
                  const status = statusFor(game.id);

                  return (
                    <li className="flex items-center gap-3 p-4" key={game.id}>
                      <span className="min-w-0 flex-1 truncate font-medium">{game.name}</span>
                      <ToggleGroup
                        aria-label={`${game.name} result`}
                        value={status ? [status] : []}
                        onValueChange={(value) => {
                          // An empty group means the game wasn't played at all.
                          const next =
                            value[0] === "completed" || value[0] === "played" ? value[0] : null;

                          void setPlay(game.id, next);
                        }}
                        variant="outline"
                        size="sm"
                      >
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <ToggleGroupItem
                                value="completed"
                                className="rounded-full data-[pressed]:border-primary! data-[pressed]:bg-primary! data-[pressed]:text-primary-foreground! data-[pressed]:hover:bg-primary! data-[pressed]:hover:text-primary-foreground!"
                                aria-label={`${game.name}: played and succeeded`}
                              />
                            }
                          >
                            <Check weight="bold" />
                          </TooltipTrigger>
                          <TooltipContent>Played &amp; succeeded</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <ToggleGroupItem
                                value="played"
                                className="rounded-full data-[pressed]:border-foreground! data-[pressed]:bg-foreground! data-[pressed]:text-background! data-[pressed]:hover:bg-foreground! data-[pressed]:hover:text-background!"
                                aria-label={`${game.name}: played and failed`}
                              />
                            }
                          >
                            <X weight="bold" />
                          </TooltipTrigger>
                          <TooltipContent>Played &amp; failed</TooltipContent>
                        </Tooltip>
                      </ToggleGroup>
                      {game.url ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                render={<a href={game.url} target="_blank" rel="noreferrer" />}
                                variant="outline"
                                size="icon-sm"
                                className="rounded-full text-primary"
                                aria-label={`Play ${game.name} now`}
                              />
                            }
                          >
                            <GameController weight="regular" />
                          </TooltipTrigger>
                          <TooltipContent>Play game</TooltipContent>
                        </Tooltip>
                      ) : (
                        <span className="size-7" aria-hidden="true" />
                      )}
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>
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
