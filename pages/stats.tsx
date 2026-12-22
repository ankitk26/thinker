import { Link } from "@void/react";
import { GameController, SquaresFour } from "@phosphor-icons/react";
import { cn } from "cn";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { GameLink } from "../components/ui/game-link";
import type { Props } from "./stats.server";

type GameRow = Props["games"][number];

type Play = Props["plays"][number];

type GameStats = {
  game: GameRow;
  played: number;
  wins: number;
  losses: number;
  bestStreak: number;
};

/** Icon tile for a game: its catalog SVG icon, or a fallback glyph. */
function GameIcon({ game }: { game: GameRow }) {
  const iconUrl = game.icon ?? "";

  // Reject protocol-relative URLs ("//host/x.svg"), which would inherit the
  // page scheme and can point anywhere.
  const iconLink =
    /^https?:\/\//i.test(iconUrl) || (iconUrl.startsWith("/") && !iconUrl.startsWith("//"));

  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted">
      {iconLink ? (
        <img src={game.icon ?? undefined} alt="" loading="lazy" className="size-5 rounded-[4px]" />
      ) : (
        <GameController className="size-4 text-muted-foreground" aria-hidden="true" />
      )}
    </span>
  );
}

/** Days since the epoch, so calendar gaps between play days are detectable. */
function dayNumber(day: string): number {
  const [year, month, date] = day.split("-").map(Number);

  return Date.UTC(year, month - 1, date) / 86_400_000;
}

/**
 * All-time per-game stats across every month: wins, losses, games played and
 * the longest run of consecutive days won. A missed day or a loss ends a
 * streak; days are walked in calendar order, ignoring months.
 */
function collectStats(games: Array<GameRow>, plays: Array<Play>): Array<GameStats> {
  const statusByGame = new Map<string, Map<string, "completed" | "played">>();

  for (const game of games) {
    statusByGame.set(game.id, new Map());
  }

  for (const play of plays) {
    statusByGame.get(play.gameId)?.set(play.day, play.status);
  }

  return games.map((game) => {
    const days = [
      ...(statusByGame.get(game.id) ?? new Map<string, "completed" | "played">()).entries(),
    ].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

    let wins = 0;
    let losses = 0;
    let bestStreak = 0;
    let streak = 0;
    let previous: number | null = null;

    for (const [day, status] of days) {
      const current = dayNumber(day);
      const consecutive = previous !== null && current === previous + 1;

      if (status === "completed") {
        wins += 1;
        streak = consecutive ? streak + 1 : 1;
        bestStreak = Math.max(bestStreak, streak);
      } else {
        losses += 1;
        streak = 0;
      }

      previous = current;
    }

    return { game, played: wins + losses, wins, losses, bestStreak };
  });
}

export default function StatsPage({ games, plays }: Props) {
  const rows = collectStats(games, plays);

  const totals = rows.reduce(
    (sum, row) => ({
      played: sum.played + row.played,
      wins: sum.wins + row.wins,
      losses: sum.losses + row.losses,
      bestStreak: Math.max(sum.bestStreak, row.bestStreak),
    }),
    { played: 0, wins: 0, losses: 0, bestStreak: 0 },
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16">
      <section className="flex flex-wrap items-baseline justify-between gap-2 pb-6 pt-8 sm:pt-10">
        <h1 className="font-heading text-3xl font-bold uppercase tracking-tight">Stats</h1>
      </section>

      <p className="mb-4 text-xs text-muted-foreground">
        Every month since you started, all-time: wins, losses, games played and the longest run of
        consecutive days you beat each game.
      </p>

      {rows.length === 0 ? (
        <Empty className="rounded-xl border border-border px-6 py-14">
          <EmptyHeader>
            <EmptyTitle>No games yet</EmptyTitle>
            <EmptyDescription>
              Add games from your{" "}
              <Link href="/" prefetch="hover">
                Puzzle log
              </Link>
              .
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Card className="gap-0 py-0">
          {/* Mobile: stacked stat rows, no horizontal scrolling */}
          <ul className="divide-y divide-border/60 sm:hidden">
            {rows.map(({ game, played, wins, losses, bestStreak }) => (
              <li key={game.id} className="px-5 py-5 sm:px-4 sm:py-3">
                <div className="flex items-center gap-3">
                  <GameIcon game={game} />
                  <div className="min-w-0 text-sm font-semibold">
                    {game.url ? (
                      <GameLink
                        name={game.name}
                        url={game.url}
                        className="underline-offset-4 hover:text-primary hover:underline"
                      >
                        {game.name}
                      </GameLink>
                    ) : (
                      <span>{game.name}</span>
                    )}
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-4 gap-3 text-center">
                  <div>
                    <dt className="text-[11px] font-medium text-muted-foreground">Played</dt>
                    <dd className="mt-1 text-sm font-semibold tabular-nums">{played}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-muted-foreground">Wins</dt>
                    <dd
                      className={cn(
                        "mt-1 text-sm font-semibold tabular-nums",
                        wins > 0 ? "text-foreground" : "text-muted-foreground/40",
                      )}
                    >
                      {wins}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-muted-foreground">Losses</dt>
                    <dd
                      className={cn(
                        "mt-1 text-sm font-semibold tabular-nums",
                        losses > 0 ? "text-foreground/70" : "text-muted-foreground/40",
                      )}
                    >
                      {losses}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-muted-foreground">Best streak</dt>
                    <dd
                      className={cn(
                        "mt-1 text-sm font-semibold tabular-nums",
                        bestStreak > 0 ? "text-primary" : "text-muted-foreground/40",
                      )}
                    >
                      {bestStreak}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
            <li className="bg-muted/40 px-5 py-5 sm:px-4 sm:py-3">
              <div className="flex items-center gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted">
                  <SquaresFour className="size-4 text-muted-foreground" aria-hidden="true" />
                </span>
                <div className="min-w-0 text-sm font-semibold text-muted-foreground">All games</div>
              </div>
              <dl className="mt-3 grid grid-cols-4 gap-3 text-center">
                <div>
                  <dt className="text-[11px] font-medium text-muted-foreground">Played</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums">{totals.played}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-muted-foreground">Wins</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums">{totals.wins}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-muted-foreground">Losses</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums">{totals.losses}</dd>
                </div>
                <div>
                  <dt className="text-[11px] font-medium text-muted-foreground">Best streak</dt>
                  <dd className="mt-1 text-sm font-semibold tabular-nums text-primary">
                    {totals.bestStreak}
                  </dd>
                </div>
              </dl>
            </li>
          </ul>

          {/* Desktop: full table */}
          <div className="hidden sm:block">
            <table className="w-full table-fixed border-collapse text-left">
              <caption className="sr-only">All-time stats per game</caption>
              <colgroup>
                <col />
                <col className="w-24" />
                <col className="w-24" />
                <col className="w-24" />
                <col className="w-28" />
              </colgroup>
              <thead>
                <tr className="border-b border-border/60 bg-muted/70 text-xs text-muted-foreground">
                  <th scope="col" className="px-4 py-3 font-medium">
                    Game
                  </th>
                  <th scope="col" className="px-4 py-3 text-center font-medium">
                    Played
                  </th>
                  <th scope="col" className="px-4 py-3 text-center font-medium">
                    Wins
                  </th>
                  <th scope="col" className="px-4 py-3 text-center font-medium">
                    Losses
                  </th>
                  <th scope="col" className="px-4 py-3 text-center font-medium">
                    Best streak
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ game, played, wins, losses, bestStreak }) => (
                  <tr key={game.id} className="border-b border-border/60 last:border-b-0">
                    <th scope="row" className="min-w-0 px-4 py-2.5 font-medium">
                      <div className="flex items-center gap-2.5">
                        <GameIcon game={game} />
                        <span className="min-w-0">
                          {game.url ? (
                            <GameLink
                              name={game.name}
                              url={game.url}
                              className="block max-w-full truncate underline-offset-4 hover:text-primary hover:underline"
                            >
                              {game.name}
                            </GameLink>
                          ) : (
                            <span className="block max-w-full truncate">{game.name}</span>
                          )}
                        </span>
                      </div>
                    </th>
                    <td className="px-4 py-2.5 text-center text-xs font-semibold tabular-nums">
                      {played}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-2.5 text-center text-xs font-semibold tabular-nums",
                        wins > 0 ? "text-foreground" : "text-muted-foreground/40",
                      )}
                    >
                      {wins}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-2.5 text-center text-xs font-semibold tabular-nums",
                        losses > 0 ? "text-foreground/70" : "text-muted-foreground/40",
                      )}
                    >
                      {losses}
                    </td>
                    <td
                      className={cn(
                        "px-4 py-2.5 text-center text-xs font-semibold tabular-nums",
                        bestStreak > 0 ? "text-primary" : "text-muted-foreground/40",
                      )}
                    >
                      {bestStreak}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border/60 bg-muted/40 text-xs text-muted-foreground">
                  <th scope="row" className="px-4 py-2.5 text-left font-medium">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-muted">
                        <SquaresFour className="size-4 text-muted-foreground" aria-hidden="true" />
                      </span>
                      <span className="text-muted-foreground">All games</span>
                    </div>
                  </th>
                  <td className="px-4 py-2.5 text-center font-semibold tabular-nums">
                    {totals.played}
                  </td>
                  <td className="px-4 py-2.5 text-center font-semibold tabular-nums">
                    {totals.wins}
                  </td>
                  <td className="px-4 py-2.5 text-center font-semibold tabular-nums">
                    {totals.losses}
                  </td>
                  <td className="px-3 py-2 text-center font-semibold tabular-nums text-primary">
                    {totals.bestStreak}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}
    </main>
  );
}
