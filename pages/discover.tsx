import { Link } from "@void/react";
import { fetch } from "void/client";
import { useState } from "react";
import { z } from "zod";
import {
  ArrowUpRight,
  Check,
  CircleNotch,
  GameController,
  MagnifyingGlass,
  Plus,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import type { Props } from "./discover.server";

type CatalogGame = Props["games"][number];

const fetchErrorSchema = z.object({
  data: z.object({ error: z.string().optional() }).optional(),
});

export default function DiscoverPage({ games }: Props) {
  const [rows, setRows] = useState(games);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();

  const visible = needle
    ? rows.filter(
        (game) =>
          game.name.toLowerCase().includes(needle) ||
          (game.description ?? "").toLowerCase().includes(needle),
      )
    : rows;

  async function addGame(game: CatalogGame) {
    setPendingId(game.id);
    setError(null);

    try {
      await fetch("/api/games", { method: "POST", body: { catalogGameId: game.id } });
      setRows((prev) =>
        prev.map((row) => (row.id === game.id ? { ...row, inLibrary: true, deleted: false } : row)),
      );
    } catch (error_) {
      const parsed = fetchErrorSchema.safeParse(error_);
      setError(
        parsed.success && parsed.data.data?.error
          ? parsed.data.data.error
          : "Couldn't add that game. Try again.",
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16">
      <section className="flex flex-wrap items-baseline justify-between gap-2 pb-6 pt-8 sm:pt-10">
        <h1 className="font-heading text-3xl font-bold uppercase tracking-tight">Discover</h1>
        <Button variant="ghost" size="sm" render={<Link href="/" prefetch="hover" />}>
          Back to puzzle log
        </Button>
      </section>

      <p className="mb-4 text-xs text-muted-foreground">
        Popular daily puzzles, ready to add. Your own streaks live in your library.
      </p>

      {error && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <div className="relative mb-4 max-w-sm">
        <MagnifyingGlass
          className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search games…"
          aria-label="Search games"
          className="pl-8 pr-8 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Clear search"
            className="absolute right-1 top-1/2 -translate-y-1/2"
            onClick={() => setQuery("")}
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {rows.length === 0 ? (
        <Empty className="rounded-xl border border-border px-6 py-14">
          <EmptyHeader>
            <EmptyTitle>Nothing here yet</EmptyTitle>
            <EmptyDescription>Check back soon for more games.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : visible.length === 0 ? (
        <Empty className="rounded-xl border border-border px-6 py-14">
          <EmptyHeader>
            <EmptyTitle>No matches</EmptyTitle>
            <EmptyDescription>No games match “{query.trim()}”.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2">
          {visible.map((game) => {
            const iconUrl = game.icon ?? "";
            const iconLink = /^https?:\/\//i.test(iconUrl) || iconUrl.startsWith("/");
            const live = game.inLibrary && !game.deleted;

            return (
              <Card key={game.id}>
                <CardContent className="flex flex-1 flex-col gap-4">
                  <div className="flex items-start gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-muted text-foreground">
                      {iconLink ? (
                        <img src={game.icon ?? undefined} alt="" className="size-8 rounded-md" />
                      ) : (
                        <GameController className="size-6" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-medium">{game.name}</h2>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {game.description}
                      </p>
                    </div>
                  </div>
                  <div className="mt-auto flex items-center gap-2">
                    <Button
                      size="icon"
                      variant={live ? "outline" : "default"}
                      disabled={live || pendingId === game.id}
                      aria-label={
                        live
                          ? `${game.name} is in your library`
                          : `Add ${game.name} to your library`
                      }
                      title={
                        live
                          ? "In your library"
                          : pendingId === game.id
                            ? "Adding…"
                            : "Add to library"
                      }
                      onClick={() => {
                        void addGame(game);
                      }}
                    >
                      {live ? (
                        <Check aria-hidden="true" />
                      ) : pendingId === game.id ? (
                        <CircleNotch className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Plus aria-hidden="true" />
                      )}
                    </Button>
                    {game.url && (
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Open ${game.name}`}
                        title="Open game"
                        render={<a href={game.url} target="_blank" rel="noreferrer" />}
                      >
                        <ArrowUpRight aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </section>
      )}
    </main>
  );
}
