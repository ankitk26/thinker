import { useState } from "react";
import { Link } from "@void/react";
import { Check, GameController, X } from "@phosphor-icons/react";
import { fetch } from "void/client";
import { cn } from "cn";
import { AddGameDialog } from "../src/components/add-game-dialog";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { GameLink } from "../components/ui/game-link";
import { GameIcon } from "../src/components/game-icon";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import type { Props } from "./index.server";
import { localDay, monthYear, shiftMonthPrefix } from "../src/lib/days";

type PlayStatus = "completed" | "played" | null;

type GameRow = Props["games"][number];

function statusLabel(status: PlayStatus): string {
  if (status === "completed") {
    return "played and succeeded";
  }

  if (status === "played") {
    return "played and failed";
  }

  return "did not play";
}

function monthLabel(prefix: string): string {
  const [year, month] = prefix.split("-").map(Number);

  return monthYear(new Date(year, month - 1, 1));
}

/** "2026-11-06" → "November 6, 2026" — for the read-only cutoff note. */
function prettyCutoffDay(day: string): string {
  const [year, month, dayOfMonth] = day.split("-").map(Number);

  return `${monthYear(new Date(year, month - 1, 1)).split(" ")[0]} ${dayOfMonth}, ${year}`;
}

export default function HomePage({ games, plays, earliestEditableDay }: Props) {
  const today = localDay();
  const currentMonth = today.slice(0, 7);
  const todayDayNumber = Number(today.slice(8, 10));

  // Every month from the backfill window's start through this month is
  // selectable, plus any older month that still has logs (read-only).
  const earliestMonth = earliestEditableDay.slice(0, 7);
  const monthValues = new Set<string>([currentMonth]);

  for (let month = currentMonth; month >= earliestMonth; month = shiftMonthPrefix(month, -1)) {
    monthValues.add(month);
  }

  for (const play of plays) {
    monthValues.add(play.day.slice(0, 7));
  }

  const monthOptions = [...monthValues]
    .sort()
    .reverse()
    .map((value) => ({ value, label: monthLabel(value) }));

  const [rows, setRows] = useState(games);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);

  const [statuses, setStatuses] = useState(() => {
    const map = new Map<string, "completed" | "played">();

    for (const play of plays) {
      map.set(`${play.gameId}:${play.day}`, play.status);
    }

    return map;
  });

  const [saveError, setSaveError] = useState(false);

  const [year, month] = selectedMonth.split("-").map(Number);
  const isCurrentMonth = selectedMonth === currentMonth;
  // Editable from the backfill window's start onward, one day at a time.
  const canEditDay = (day: number) => dayDate(day) >= earliestEditableDay;
  const todayDay = isCurrentMonth ? todayDayNumber : null;
  const dayCount = isCurrentMonth ? todayDayNumber : new Date(year, month, 0).getDate();
  const days = Array.from({ length: dayCount }, (_, index) => index + 1);

  function dayDate(day: number): string {
    return `${selectedMonth}-${String(day).padStart(2, "0")}`;
  }

  function statusFor(gameId: string, day: number): PlayStatus {
    return statuses.get(`${gameId}:${dayDate(day)}`) ?? null;
  }

  function applyStatus(key: string, status: "completed" | "played" | undefined) {
    setStatuses((prev) => {
      const next = new Map(prev);

      if (status === undefined) {
        next.delete(key);
      } else {
        next.set(key, status);
      }

      return next;
    });
  }

  async function setPlay(gameId: string, day: number, status: PlayStatus) {
    const date = dayDate(day);
    const key = `${gameId}:${date}`;
    const previous = statuses.get(key);

    applyStatus(key, status ?? undefined);
    setSaveError(false);

    try {
      await fetch("/api/plays", { method: "PUT", body: { gameId, day: date, status } });
    } catch {
      applyStatus(key, previous);
      setSaveError(true);
    }
  }

  function selectMonth(value: string) {
    setSelectedMonth(value);
  }

  /** Tap a day cell (desktop or mobile) to cycle not done → won → failed. */
  function cyclePlay(gameId: string, day: number) {
    const current = statusFor(gameId, day);
    const next = current === null ? "completed" : current === "completed" ? "played" : null;

    void setPlay(gameId, day, next);
  }

  function addGame(
    game: GameRow,
    plays?: Array<{ gameId: string; day: string; status: "completed" | "played" }>,
  ) {
    setRows((prev) => [...prev, game]);

    if (plays?.length) {
      // A re-added game comes back with its existing history.
      setStatuses((prev) => {
        const next = new Map(prev);

        for (const play of plays) {
          next.set(`${play.gameId}:${play.day}`, play.status);
        }

        return next;
      });
    }
  }

  function statsFor(gameId: string) {
    let wins = 0;
    let losses = 0;
    let bestStreak = 0;
    let currentStreak = 0;

    for (const day of days) {
      const status = statusFor(gameId, day);

      if (status === "completed") {
        wins += 1;
        currentStreak += 1;
        bestStreak = Math.max(bestStreak, currentStreak);
      } else {
        if (status === "played") {
          losses += 1;
        }

        currentStreak = 0;
      }
    }

    return { bestStreak, wins, losses };
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16">
      <section className="flex flex-col gap-4 pb-6 pt-8 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:pt-10">
        <div>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight">Puzzle log</h1>
          <p className="mt-0.5 text-sm font-semibold text-muted-foreground">
            Tap a date, mark your day. Streaks grow themselves. 🌱
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="min-w-0 flex-1 sm:flex-none">
            <Select
              items={monthOptions}
              value={selectedMonth}
              onValueChange={(value) => {
                if (value !== null) {
                  selectMonth(value);
                }
              }}
            >
              <SelectTrigger
                aria-label="Select month"
                className="h-9 w-full min-w-0 justify-between sm:h-8 sm:w-fit sm:min-w-36"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-w-[calc(100vw-2rem)] min-w-44">
                {monthOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <AddGameDialog onAdded={addGame} />
        </div>
      </section>

      {selectedMonth <= earliestMonth && (
        <p className="pb-4 text-xs text-muted-foreground">
          You can add or edit logs from {prettyCutoffDay(earliestEditableDay)} onward.
        </p>
      )}

      {saveError && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          Couldn&apos;t save that. Try again.
        </p>
      )}

      {rows.length === 0 ? (
        <Empty className="px-6 py-14">
          <EmptyMedia variant="icon">
            <GameController />
          </EmptyMedia>
          <EmptyHeader>
            <EmptyTitle>Nothing to play yet</EmptyTitle>
            <EmptyDescription>
              Use Add game to add the games you play — or pick popular ones from{" "}
              <Link href="/discover" prefetch="hover">
                Discover
              </Link>{" "}
              — then come back each day and mark them.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <Card className="hidden gap-0 py-0 sm:block">
            <ScrollArea type="auto" className="w-full rounded-none border-0">
              <ScrollAreaViewport
                role="region"
                aria-label={`${monthLabel(selectedMonth)} game results`}
                className="w-full"
              >
                <ScrollAreaContent className="p-0">
                  <table className="w-full min-w-[992px] table-fixed border-collapse">
                    <caption className="sr-only">
                      {monthLabel(selectedMonth)} daily game results
                    </caption>
                    <colgroup>
                      <col className="w-40 sm:w-56" />
                      {days.map((day) => (
                        <col key={day} />
                      ))}
                      <col className="w-[72px]" />
                      <col className="w-[52px]" />
                      <col className="w-[56px]" />
                    </colgroup>
                    <thead>
                      <tr>
                        <th
                          scope="col"
                          className="sticky left-0 z-10 border-r border-b border-hairline bg-card px-3 py-2.5 text-left text-xs font-medium text-muted-foreground"
                        >
                          Game
                        </th>
                        {days.map((day) => (
                          <th
                            key={day}
                            scope="col"
                            aria-current={todayDay === day ? "date" : undefined}
                            className={cn(
                              "border-b border-hairline px-0 py-2.5 text-center text-xs font-medium tabular-nums",
                              todayDay === day
                                ? "font-semibold text-primary"
                                : "text-muted-foreground",
                            )}
                          >
                            {day}
                          </th>
                        ))}
                        <th
                          scope="col"
                          className="border-b border-l border-hairline bg-wash-strong px-1 py-2.5 text-center text-xs font-medium text-muted-foreground"
                        >
                          Best streak
                        </th>
                        <th
                          scope="col"
                          className="border-b border-l border-hairline bg-wash-strong px-1 py-2.5 text-center text-xs font-medium text-muted-foreground"
                        >
                          Wins
                        </th>
                        <th
                          scope="col"
                          className="border-b border-l border-hairline bg-wash-strong px-1 py-2.5 text-center text-xs font-medium text-muted-foreground"
                        >
                          Losses
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((game) => {
                        const stats = statsFor(game.id);

                        return (
                          <tr key={game.id} className="border-b border-hairline last:border-b-0">
                            <th
                              scope="row"
                              className="sticky left-0 z-10 border-r border-hairline bg-card px-3 py-2 text-left text-sm font-medium"
                            >
                              <span className="flex items-center gap-2">
                                <GameIcon icon={game.icon} />
                                {game.url ? (
                                  <GameLink
                                    name={game.name}
                                    url={game.url}
                                    className="inline-flex min-w-0 max-w-full items-center rounded-sm transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tint-ring"
                                  >
                                    <span className="line-clamp-2">{game.name}</span>
                                  </GameLink>
                                ) : (
                                  <span className="block min-w-0 line-clamp-2" title={game.name}>
                                    {game.name}
                                  </span>
                                )}
                              </span>
                            </th>
                            {days.map((day) => {
                              const status = statusFor(game.id, day);

                              if (!canEditDay(day)) {
                                return (
                                  <td key={day} className="p-0 text-center">
                                    <span
                                      aria-label={`${game.name} on ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)}`}
                                      title={`${game.name}, ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)}`}
                                      className={cn(
                                        "mx-auto flex size-6 items-center justify-center rounded-md",
                                        status === "played" &&
                                          "rounded-full bg-tint-destructive-soft",
                                      )}
                                    >
                                      {status === "completed" ? (
                                        <Check
                                          weight="bold"
                                          className="size-3.5 text-primary"
                                          aria-hidden="true"
                                        />
                                      ) : status === "played" ? (
                                        <X
                                          weight="bold"
                                          className="size-3.5 text-destructive"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <span
                                          className="block size-1.5 rounded-full bg-tint-muted-strong"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </span>
                                  </td>
                                );
                              }

                              return (
                                <td key={day} className="p-0 text-center">
                                  <Button
                                    variant="ghost"
                                    size="icon-xs"
                                    className={cn(
                                      "mx-auto",
                                      status === "played" &&
                                        "rounded-full bg-tint-destructive-soft",
                                    )}
                                    onClick={() => {
                                      cyclePlay(game.id, day);
                                    }}
                                    aria-label={`${game.name} on ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)} — click to change`}
                                    title={`${game.name}, ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)} — click to change`}
                                  >
                                    {status === "completed" ? (
                                      <Check
                                        weight="bold"
                                        className="size-3.5 text-primary"
                                        aria-hidden="true"
                                      />
                                    ) : status === "played" ? (
                                      <X
                                        weight="bold"
                                        className="size-3.5 text-destructive"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <span
                                        className="block size-1.5 rounded-full bg-tint-muted-strong"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </Button>
                                </td>
                              );
                            })}
                            <td
                              className={cn(
                                "border-l border-hairline bg-wash-soft px-1 text-center text-xs font-semibold tabular-nums",
                                stats.bestStreak > 0 ? "text-primary" : "text-faint",
                              )}
                            >
                              {stats.bestStreak}
                            </td>
                            <td
                              className={cn(
                                "border-l border-hairline bg-wash-soft px-1 text-center text-xs font-semibold tabular-nums",
                                stats.wins > 0 ? "text-foreground" : "text-faint",
                              )}
                            >
                              {stats.wins}
                            </td>
                            <td
                              className={cn(
                                "border-l border-hairline bg-wash-soft px-1 text-center text-xs font-semibold tabular-nums",
                                stats.losses > 0 ? "text-foreground-dim" : "text-faint",
                              )}
                            >
                              {stats.losses}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </ScrollAreaContent>
              </ScrollAreaViewport>
              {/* Swipe to scroll on touch screens; the drag bar shows from sm up. */}
              <ScrollAreaScrollbar orientation="horizontal" className="max-sm:hidden">
                <ScrollAreaThumb />
              </ScrollAreaScrollbar>
            </ScrollArea>
          </Card>

          {/* Mobile: one card per game — the full name always fits, and the
            month is a mini grid of day circles. Tap a circle to cycle
            not done → won → failed; today is ringed. */}
          <section
            aria-label={`${monthLabel(selectedMonth)} results, one card per game`}
            className="grid gap-3 sm:hidden"
          >
            {rows.map((game) => {
              const stats = statsFor(game.id);
              const firstWeekday = new Date(year, month - 1, 1).getDay();

              return (
                <Card key={game.id}>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <GameIcon icon={game.icon} />
                        {game.url ? (
                          <GameLink
                            name={game.name}
                            url={game.url}
                            className="min-w-0 truncate text-sm font-medium hover:text-primary"
                          >
                            {game.name}
                          </GameLink>
                        ) : (
                          <span className="min-w-0 truncate text-sm font-medium">{game.name}</span>
                        )}
                      </span>
                      {(stats.wins > 0 || stats.losses > 0) && (
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {stats.wins}W {stats.losses}L best {stats.bestStreak}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
                      {["S", "M", "T", "W", "T", "F", "S"].map((label, index) => (
                        <span key={index}>{label}</span>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-x-1 gap-y-1.5">
                      {Array.from({ length: firstWeekday }, (_, index) => (
                        <span key={`blank-${index}`} />
                      ))}
                      {days.map((day) => {
                        const status = statusFor(game.id, day);
                        const today = isCurrentMonth && day === todayDayNumber;

                        const glyph =
                          status === "completed" ? (
                            <Check weight="bold" className="size-3.5" aria-hidden="true" />
                          ) : status === "played" ? (
                            <X weight="bold" className="size-3.5" aria-hidden="true" />
                          ) : (
                            <span className="text-muted-foreground-dim">{day}</span>
                          );

                        const circleClass = cn(
                          "flex size-8 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                          status === "completed" && "bg-primary text-primary-foreground",
                          status === "played" && "bg-tint-destructive text-destructive",
                          status === null && "bg-tint-muted",
                          today && "ring-1 ring-primary",
                        );

                        if (!canEditDay(day)) {
                          return (
                            <span
                              key={day}
                              aria-label={`${game.name} on ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)}`}
                              className={cn(circleClass, "cursor-default opacity-70")}
                            >
                              {glyph}
                            </span>
                          );
                        }

                        return (
                          <Button
                            key={day}
                            variant="ghost"
                            size="icon"
                            className={cn(circleClass, "hover:bg-tint-foreground")}
                            onClick={() => {
                              cyclePlay(game.id, day);
                            }}
                            aria-label={`${game.name} on ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)} — tap to change`}
                          >
                            {glyph}
                          </Button>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </section>
        </>
      )}
    </main>
  );
}
