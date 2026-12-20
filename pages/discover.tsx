import { Link } from "@void/react";
import { fetch } from "void/client";
import { useState } from "react";
import { z } from "zod";
import { GameController } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { Props } from "./discover.server";

type CatalogGame = Props["games"][number];

const fetchErrorSchema = z.object({
  data: z.object({ error: z.string().optional() }).optional(),
});

export default function DiscoverPage({ games }: Props) {
  const [rows, setRows] = useState(games);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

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
        <Link
          href="/"
          prefetch="hover"
          className="text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          Back to puzzle log
        </Link>
      </section>

      <p className="mb-4 text-xs text-muted-foreground">
        Popular daily puzzles, ready to add. Your own streaks live in your library.
      </p>

      {error && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {rows.length === 0 ? (
        <section className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-6 py-14 text-center">
          <h2 className="font-heading text-base font-medium tracking-tight">Nothing here yet</h2>
          <p className="text-sm text-muted-foreground">Check back soon for more games.</p>
        </section>
      ) : (
        <section className="grid gap-3 sm:grid-cols-2">
          {rows.map((game) => {
            const iconUrl = game.icon ?? "";
            const iconLink = /^https?:\/\//i.test(iconUrl) || iconUrl.startsWith("/");
            const live = game.inLibrary && !game.deleted;

            return (
              <article
                key={game.id}
                className="flex flex-col gap-4 rounded-xl bg-card p-4 text-card-foreground ring-1 ring-foreground/10"
              >
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted text-foreground">
                    {iconLink ? (
                      <img src={game.icon ?? undefined} alt="" className="size-6 rounded-md" />
                    ) : (
                      <GameController className="size-5" aria-hidden="true" />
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
                    size="sm"
                    variant={live ? "outline" : "default"}
                    disabled={live || pendingId === game.id}
                    aria-label={
                      live ? `${game.name} is in your library` : `Add ${game.name} to your library`
                    }
                    onClick={() => {
                      void addGame(game);
                    }}
                  >
                    {live
                      ? "In your library"
                      : pendingId === game.id
                        ? "Adding…"
                        : "Add to library"}
                  </Button>
                  {game.url && (
                    <Button
                      size="sm"
                      variant="ghost"
                      render={<a href={game.url} target="_blank" rel="noreferrer" />}
                    >
                      Open game
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
