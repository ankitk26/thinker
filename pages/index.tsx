import { useEffect, useRef, useState } from "react";
import { Link } from "@void/react";
import { fetch } from "void/client";
import { z } from "zod";
import { CaretDown, Check, GameController, Plus, X } from "@phosphor-icons/react";
import { cn } from "cn";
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
  SelectItemIndicator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/react/tooltip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Props } from "./index.server";
import { localDay, monthYear, shiftMonthPrefix } from "../src/lib/days";

type PlayStatus = "completed" | "played" | null;

type GameRow = Props["games"][number];

const iconButtonClass =
  "inline-flex size-6 items-center justify-center rounded-full border border-border bg-transparent text-muted-foreground transition-colors outline-none hover:border-foreground/30 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50";

const succeededButtonClass = cn(
  iconButtonClass,
  "data-[pressed]:border-primary data-[pressed]:bg-primary data-[pressed]:text-primary-foreground data-[pressed]:hover:bg-primary data-[pressed]:hover:text-primary-foreground",
);

const failedButtonClass = cn(
  iconButtonClass,
  "data-[pressed]:border-foreground data-[pressed]:bg-foreground data-[pressed]:text-background data-[pressed]:hover:bg-foreground data-[pressed]:hover:text-background",
);

const tooltipClass =
  "rounded-md border border-border bg-accent px-1.5 py-0.5 text-xs leading-tight font-normal text-foreground shadow-lg";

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
  const [editingDay, setEditingDay] = useState<number | null>(todayDayNumber);

  const [statuses, setStatuses] = useState(() => {
    const map = new Map<string, "completed" | "played">();

    for (const play of plays) {
      map.set(`${play.gameId}:${play.day}`, play.status);
    }

    return map;
  });

  const [saveError, setSaveError] = useState(false);
  const tableRef = useRef<HTMLTableElement>(null);

  const [year, month] = selectedMonth.split("-").map(Number);
  const isCurrentMonth = selectedMonth === currentMonth;
  // Editable from the backfill window's start onward, one day at a time.
  const canEditDay = (day: number) => dayDate(day) >= earliestEditableDay;
  const todayDay = isCurrentMonth ? todayDayNumber : null;
  const dayCount = isCurrentMonth ? todayDayNumber : new Date(year, month, 0).getDate();
  const days = Array.from({ length: dayCount }, (_, index) => index + 1);

  useEffect(() => {
    const table = tableRef.current;

    if (!table) {
      return;
    }

    const viewport = table.closest('[data-slot="scroll-area-viewport"]');

    if (!viewport) {
      return;
    }

    if (editingDay === null) {
      viewport.scrollTo({ left: 0 });

      return;
    }

    const column = table.querySelector(`[data-editing-column="${editingDay}"]`);

    if (!column) {
      return;
    }

    const stickyCell = table.querySelector("thead th");

    const stickyWidth = stickyCell ? stickyCell.getBoundingClientRect().width : 0;

    const columnRect = column.getBoundingClientRect();
    const viewportRect = viewport.getBoundingClientRect();

    if (columnRect.right > viewportRect.right) {
      viewport.scrollTo({
        left: viewport.scrollLeft + columnRect.right - viewportRect.right + 8,
        behavior: "smooth",
      });
    } else if (columnRect.left < viewportRect.left + stickyWidth) {
      viewport.scrollTo({
        left: Math.max(
          0,
          viewport.scrollLeft - (viewportRect.left + stickyWidth - columnRect.left) - 8,
        ),
        behavior: "smooth",
      });
    }
  }, [editingDay, selectedMonth]);

  // Collapse the editing column when a press lands anywhere outside the table.
  useEffect(() => {
    if (editingDay === null) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (tableRef.current && event.composedPath().includes(tableRef.current)) {
        return;
      }

      setEditingDay(null);
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [editingDay]);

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
    setEditingDay(value === currentMonth ? todayDayNumber : null);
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
        <h1 className="font-heading text-3xl font-bold uppercase tracking-tight">Puzzle log</h1>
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
                className="inline-flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border bg-background px-2.5 text-sm font-medium text-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 sm:h-8 sm:w-fit sm:min-w-36"
              >
                <SelectValue />
                <CaretDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </SelectTrigger>
              <SelectContent className="max-w-[calc(100vw-2rem)] min-w-[var(--anchor-width)] rounded-lg border border-border bg-popover p-1 text-sm text-popover-foreground shadow-lg">
                {monthOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="flex cursor-default items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm outline-none data-[highlighted]:bg-muted data-[selected]:font-medium"
                  >
                    {option.label}
                    <SelectItemIndicator>
                      <Check weight="bold" className="size-3.5 text-primary" aria-hidden="true" />
                    </SelectItemIndicator>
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
          You can add or edit logs from {prettyCutoffDay(earliestEditableDay)} onward — earlier days
          are read-only.
        </p>
      )}

      {saveError && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          Couldn&apos;t save that. Try again.
        </p>
      )}

      {rows.length === 0 ? (
        <section className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border px-6 py-14 text-center">
          <span className="grid size-8 place-items-center rounded-lg bg-muted text-foreground">
            <GameController className="size-4" aria-hidden="true" />
          </span>
          <div className="flex max-w-sm flex-col gap-2">
            <h2 className="font-heading text-base font-medium tracking-tight">
              Nothing to play yet
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Use Add game to add the games you play — or pick popular ones from{" "}
              <Link
                href="/discover"
                prefetch="hover"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Discover
              </Link>{" "}
              — then come back each day and mark them.
            </p>
          </div>
        </section>
      ) : (
        <>
          <section className="hidden overflow-hidden rounded-xl bg-card text-sm text-card-foreground ring-1 ring-foreground/10 sm:block">
            <ScrollArea type="auto" className="w-full rounded-none border-0">
              <ScrollAreaViewport
                role="region"
                aria-label={`${monthLabel(selectedMonth)} game results`}
                className="w-full"
              >
                <ScrollAreaContent className="p-0">
                  <table
                    ref={tableRef}
                    className="w-full min-w-[992px] table-fixed border-collapse"
                  >
                    <caption className="sr-only">
                      {monthLabel(selectedMonth)} daily game results
                    </caption>
                    <colgroup>
                      <col className="w-32 sm:w-40" />
                      {days.map((day) => (
                        <col key={day} className={day === editingDay ? "w-14" : undefined} />
                      ))}
                      <col className="w-[72px]" />
                      <col className="w-[52px]" />
                      <col className="w-[56px]" />
                    </colgroup>
                    <thead>
                      <tr>
                        <th
                          scope="col"
                          className="sticky left-0 z-10 border-r border-b border-border/60 bg-card px-3 py-2.5 text-left text-xs font-medium text-muted-foreground"
                        >
                          Game
                        </th>
                        {days.map((day) => (
                          <th
                            key={day}
                            scope="col"
                            data-editing-column={day === editingDay ? day : undefined}
                            aria-current={
                              todayDay === day ? "date" : editingDay === day ? "true" : undefined
                            }
                            className={cn(
                              "border-b border-border/60 px-0 py-2.5 text-center text-[10px] font-medium tabular-nums",
                              day === editingDay
                                ? "font-semibold text-primary"
                                : "text-muted-foreground",
                            )}
                          >
                            {canEditDay(day) ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDay((current) => (current === day ? null : day));
                                }}
                                aria-label={`Edit results on ${monthLabel(selectedMonth)} ${day}`}
                                title={`Edit results on ${monthLabel(selectedMonth)} ${day}`}
                                className="mx-auto rounded-md px-1.5 py-1 outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
                              >
                                {day}
                              </button>
                            ) : (
                              day
                            )}
                          </th>
                        ))}
                        <th
                          scope="col"
                          className="border-b border-l border-border/60 bg-muted/70 px-1 py-2.5 text-center text-[11px] font-medium text-muted-foreground"
                        >
                          Best streak
                        </th>
                        <th
                          scope="col"
                          className="border-b border-l border-border/60 bg-muted/70 px-1 py-2.5 text-center text-[11px] font-medium text-muted-foreground"
                        >
                          Wins
                        </th>
                        <th
                          scope="col"
                          className="border-b border-l border-border/60 bg-muted/70 px-1 py-2.5 text-center text-[11px] font-medium text-muted-foreground"
                        >
                          Losses
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((game) => {
                        const stats = statsFor(game.id);

                        return (
                          <tr key={game.id} className="border-b border-border/60 last:border-b-0">
                            <th
                              scope="row"
                              className="sticky left-0 z-10 border-r border-border/60 bg-card px-3 py-2 text-left font-medium"
                            >
                              {game.url ? (
                                <a
                                  href={game.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label={`Play ${game.name}`}
                                  title={`Play ${game.name}`}
                                  className="inline-flex max-w-full items-center rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
                                >
                                  <span className="truncate">{game.name}</span>
                                </a>
                              ) : (
                                <span className="block truncate">{game.name}</span>
                              )}
                            </th>
                            {days.map((day) => {
                              if (day === editingDay) {
                                const dayStatus = statusFor(game.id, day);

                                return (
                                  <td key={day} className="bg-primary/[0.04] p-0 align-middle">
                                    <ToggleGroup
                                      aria-label={`${game.name} result on ${monthLabel(selectedMonth)} ${day}`}
                                      value={dayStatus ? [dayStatus] : []}
                                      onValueChange={(value) => {
                                        const next =
                                          value[0] === "completed" || value[0] === "played"
                                            ? value[0]
                                            : null;

                                        void setPlay(game.id, day, next);
                                      }}
                                      className="flex items-center justify-center gap-1"
                                    >
                                      <Tooltip delay={100}>
                                        <TooltipTrigger
                                          render={
                                            <Toggle
                                              value="completed"
                                              className={succeededButtonClass}
                                              aria-label={`${game.name}: played and succeeded`}
                                            />
                                          }
                                        >
                                          <Check weight="bold" className="size-3.5" />
                                        </TooltipTrigger>
                                        <TooltipContent className={tooltipClass}>
                                          Played &amp; succeeded
                                        </TooltipContent>
                                      </Tooltip>
                                      <Tooltip delay={100}>
                                        <TooltipTrigger
                                          render={
                                            <Toggle
                                              value="played"
                                              className={failedButtonClass}
                                              aria-label={`${game.name}: played and failed`}
                                            />
                                          }
                                        >
                                          <X weight="bold" className="size-3.5" />
                                        </TooltipTrigger>
                                        <TooltipContent className={tooltipClass}>
                                          Played &amp; failed
                                        </TooltipContent>
                                      </Tooltip>
                                    </ToggleGroup>
                                  </td>
                                );
                              }

                              const status = statusFor(game.id, day);

                              if (!canEditDay(day)) {
                                return (
                                  <td key={day} className="p-0 text-center">
                                    <span
                                      aria-label={`${game.name} on ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)}`}
                                      title={`${game.name}, ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)}`}
                                      className="mx-auto flex size-6 items-center justify-center rounded-md"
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
                                          className="size-3.5 text-foreground/80"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <span
                                          className="block size-1.5 rounded-full bg-muted-foreground/30"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </span>
                                  </td>
                                );
                              }

                              return (
                                <td key={day} className="p-0 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingDay(day);
                                    }}
                                    aria-label={`Edit ${game.name} on ${monthLabel(selectedMonth)} ${day}`}
                                    title={`${game.name}, ${monthLabel(selectedMonth)} ${day}: ${statusLabel(status)} — click to edit`}
                                    className="mx-auto flex size-6 items-center justify-center rounded-md outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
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
                                        className="size-3.5 text-foreground/80"
                                        aria-hidden="true"
                                      />
                                    ) : (
                                      <span
                                        className="block size-1.5 rounded-full bg-muted-foreground/30"
                                        aria-hidden="true"
                                      />
                                    )}
                                  </button>
                                </td>
                              );
                            })}
                            <td
                              className={cn(
                                "border-l border-border/60 bg-muted/40 px-1 text-center text-xs font-semibold tabular-nums",
                                stats.bestStreak > 0 ? "text-primary" : "text-muted-foreground/40",
                              )}
                            >
                              {stats.bestStreak}
                            </td>
                            <td
                              className={cn(
                                "border-l border-border/60 bg-muted/40 px-1 text-center text-xs font-semibold tabular-nums",
                                stats.wins > 0 ? "text-foreground" : "text-muted-foreground/40",
                              )}
                            >
                              {stats.wins}
                            </td>
                            <td
                              className={cn(
                                "border-l border-border/60 bg-muted/40 px-1 text-center text-xs font-semibold tabular-nums",
                                stats.losses > 0
                                  ? "text-foreground/70"
                                  : "text-muted-foreground/40",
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
          </section>

          {/* Mobile agenda: days as rows, one compact column per game — nothing scrolls
            sideways. Tap a day to edit it; today is first and highlighted. */}
          <section
            aria-label={`${monthLabel(selectedMonth)} results, one day per row`}
            className="overflow-hidden rounded-xl bg-card text-sm text-card-foreground ring-1 ring-foreground/10 sm:hidden"
          >
            <div className="flex items-center gap-1.5 border-b border-border/60 bg-muted/70 px-3 py-2">
              <span className="w-9 shrink-0 text-[10px] font-medium text-muted-foreground">
                Day
              </span>
              {rows.map((game) => (
                <span
                  key={game.id}
                  className="min-w-0 flex-1 truncate text-center text-[10px] font-medium text-muted-foreground"
                >
                  {game.name}
                </span>
              ))}
            </div>
            <ul>
              {[...days].reverse().map((day) => {
                const editing = day === editingDay;
                const isToday = isCurrentMonth && day === todayDayNumber;
                const headerLabel = `${monthLabel(selectedMonth)} ${day}`;

                const icons = rows.map((game) => {
                  const status = statusFor(game.id, day);

                  return (
                    <span key={game.id} className="flex min-w-0 flex-1 justify-center">
                      {status === "completed" ? (
                        <Check weight="bold" className="size-5 text-primary" aria-hidden="true" />
                      ) : status === "played" ? (
                        <X weight="bold" className="size-5 text-foreground/80" aria-hidden="true" />
                      ) : (
                        <span
                          className="size-1.5 rounded-full bg-muted-foreground/30"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  );
                });

                return (
                  <li
                    key={day}
                    className={cn(
                      "border-b border-border/60 last:border-b-0",
                      isToday && "bg-primary/[0.04]",
                    )}
                  >
                    {canEditDay(day) ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDay((current) => (current === day ? null : day));
                        }}
                        aria-expanded={editing}
                        aria-label={`${headerLabel} — tap to edit results`}
                        className="flex w-full items-center gap-1.5 px-3 py-2.5 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        <span className="w-9 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                          {day}
                        </span>
                        {icons}
                      </button>
                    ) : (
                      <div
                        aria-label={headerLabel}
                        className="flex items-center gap-1.5 px-3 py-2.5"
                      >
                        <span className="w-9 shrink-0 text-xs font-semibold tabular-nums text-muted-foreground">
                          {day}
                        </span>
                        {icons}
                      </div>
                    )}
                    {editing && (
                      <div className="flex flex-col gap-1 border-t border-border/60 bg-muted/30 px-3 py-2">
                        {rows.map((game) => {
                          const dayStatus = statusFor(game.id, day);

                          return (
                            <div key={game.id} className="flex items-center justify-between gap-2">
                              <span className="min-w-0 flex-1 truncate text-xs font-medium">
                                {game.name}
                              </span>
                              <ToggleGroup
                                aria-label={`${game.name} result on ${monthLabel(selectedMonth)} ${day}`}
                                value={dayStatus ? [dayStatus] : []}
                                onValueChange={(value) => {
                                  const next =
                                    value[0] === "completed" || value[0] === "played"
                                      ? value[0]
                                      : null;

                                  void setPlay(game.id, day, next);
                                }}
                                className="flex shrink-0 items-center gap-2"
                              >
                                <Toggle
                                  value="completed"
                                  className={cn(succeededButtonClass, "size-10")}
                                  aria-label={`${game.name}: played and succeeded`}
                                >
                                  <Check weight="bold" className="size-4" />
                                </Toggle>
                                <Toggle
                                  value="played"
                                  className={cn(failedButtonClass, "size-10")}
                                  aria-label={`${game.name}: played and failed`}
                                >
                                  <X weight="bold" className="size-4" />
                                </Toggle>
                              </ToggleGroup>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}

const fetchErrorSchema = z.object({
  data: z
    .object({
      error: z.string().optional(),
    })
    .optional(),
});

function AddGameDialog({
  onAdded,
}: {
  onAdded: (
    game: GameRow,
    plays?: Array<{ gameId: string; day: string; status: "completed" | "played" }>,
  ) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Name can't be empty.");

      return;
    }

    setSaving(true);
    setError(null);

    try {
      const data = await fetch("/api/games", {
        method: "POST",
        body: { name: trimmedName, url: url.trim() || undefined },
      });

      onAdded(data.game, "plays" in data ? data.plays : undefined);
      setOpen(false);
      setName("");
      setUrl("");
    } catch (error_) {
      const parsed = fetchErrorSchema.safeParse(error_);
      setError(
        parsed.success && parsed.data.data?.error
          ? parsed.data.data.error
          : "Couldn't add that game. Try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="h-9 shrink-0 sm:h-8" />}>
        <Plus className="size-3.5" aria-hidden="true" />
        Add game
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add a game</DialogTitle>
          <DialogDescription>Add a puzzle you play to your monthly log.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            void submit(event);
          }}
          className="flex flex-col gap-4"
        >
          <FieldGroup>
            <Field>
              <FieldLabel>Game name</FieldLabel>
              <Input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Wordle"
                required
                maxLength={80}
                className="h-9 sm:h-8"
              />
            </Field>
            <Field>
              <FieldLabel>Link</FieldLabel>
              <Input
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://nytimes.com/games/wordle"
                type="url"
                maxLength={300}
                className="h-9 sm:h-8"
              />
            </Field>
          </FieldGroup>
          {error && <FieldError>{error}</FieldError>}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" className="h-9 sm:h-8" />}>
              Cancel
            </DialogClose>
            <Button type="submit" className="h-9 sm:h-8" disabled={saving}>
              {saving ? "Adding…" : "Add game"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
