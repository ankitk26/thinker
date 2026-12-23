import { fetch } from "void/client";
import { useState } from "react";
import { z } from "zod";
import { MagnifyingGlass, X } from "@phosphor-icons/react";
import { cn } from "cn";
import { GameCard } from "../src/components/game-card";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Props } from "./discover.server";

type CatalogGame = Props["games"][number];

/** Category slugs in display order, with their section heading labels. */
type CategorySlug =
  | "word"
  | "geography"
  | "science"
  | "trivia"
  | "video-games"
  | "music"
  | "sports"
  | "logic-puzzles"
  | "casual";

const CATEGORY_SECTIONS: Array<{ slug: CategorySlug; label: string }> = [
  { slug: "word", label: "Word" },
  { slug: "geography", label: "Geography" },
  { slug: "science", label: "Science" },
  { slug: "trivia", label: "Trivia" },
  { slug: "video-games", label: "Video games" },
  { slug: "music", label: "Music" },
  { slug: "sports", label: "Sports" },
  { slug: "logic-puzzles", label: "Logic & puzzles" },
  { slug: "casual", label: "Casual" },
];

function isCategorySlug(value: string): value is CategorySlug {
  return CATEGORY_SECTIONS.some((section) => section.slug === value);
}

function categoryLabel(slug: CategorySlug): string {
  return CATEGORY_SECTIONS.find((section) => section.slug === slug)?.label ?? slug;
}

/** Per-category accent for section headings, from the chart palette so a
    theme recolors every category at once (casual stays neutral). */
const CATEGORY_ACCENTS: Record<CategorySlug, string> = {
  word: "text-chart-1",
  geography: "text-chart-6",
  science: "text-chart-5",
  trivia: "text-chart-3",
  "video-games": "text-chart-7",
  music: "text-chart-8",
  sports: "text-chart-4",
  "logic-puzzles": "text-chart-9",
  casual: "text-muted-foreground",
};

const fetchErrorSchema = z.object({
  data: z.object({ error: z.string().optional() }).optional(),
});

export default function DiscoverPage({ games }: Props) {
  const [rows, setRows] = useState(games);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategorySlug | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();

  const visible = rows.filter(
    (game) =>
      (!needle || game.name.toLowerCase().includes(needle)) &&
      (!category || game.category === category),
  );

  const sections = CATEGORY_SECTIONS.map((section) => ({
    ...section,
    games: visible.filter((game) => game.category === section.slug),
  }));

  const activeSections = sections.filter((section) => section.games.length > 0);

  const leftovers = visible.filter((game) => !(game.category && isCategorySlug(game.category)));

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
      <section className="flex flex-wrap items-baseline justify-between gap-2 pb-2 pt-8 sm:pt-10">
        <div>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight">Discover</h1>
          <p className="mt-0.5 text-sm font-semibold text-muted-foreground">
            Popular daily puzzles, ready to add. Your streaks live in your library.
          </p>
        </div>
      </section>

      {error && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-64 flex-1 sm:max-w-sm">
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

        <Select
          value={category ?? "all"}
          onValueChange={(value) => {
            if (value === null || !isCategorySlug(value)) {
              setCategory(null);

              return;
            }

            setCategory(value);
          }}
          items={[
            { value: "all", label: "All categories" },
            ...CATEGORY_SECTIONS.map((section) => ({
              value: section.slug,
              label: section.label,
            })),
          ]}
        >
          <SelectTrigger aria-label="Filter by category" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {CATEGORY_SECTIONS.map((section) => {
              const count = rows.filter((game) => game.category === section.slug).length;

              if (count === 0) {
                return null;
              }

              return (
                <SelectItem key={section.slug} value={section.slug}>
                  {section.label} ({count})
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {rows.length === 0 ? (
        <Empty className="px-6 py-14">
          <EmptyHeader>
            <EmptyTitle>Nothing here yet</EmptyTitle>
            <EmptyDescription>Check back soon for more games.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : visible.length === 0 ? (
        <Empty className="px-6 py-14">
          <EmptyHeader>
            <EmptyTitle>No matches</EmptyTitle>
            <EmptyDescription>
              {needle && category
                ? `No games match “${query.trim()}” in ${categoryLabel(category)}.`
                : needle
                  ? `No games match “${query.trim()}”.`
                  : "No games in this category yet."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {activeSections.map((section) => {
            const accent = CATEGORY_ACCENTS[section.slug];

            return (
              <section key={section.slug} className="mb-8">
                {category === null && (
                  <div className="mb-3 flex items-baseline gap-3">
                    <h2 className={cn("font-heading text-lg font-bold tracking-tight", accent)}>
                      {section.label}
                    </h2>
                    <span className="text-xs text-muted-foreground">{section.games.length}</span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                )}
                <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                  {section.games.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      pending={pendingId === game.id}
                      onAdd={addGame}
                    />
                  ))}
                </div>
              </section>
            );
          })}
          {leftovers.length > 0 && (
            <section className="mb-8">
              <div className="mb-3 flex items-baseline gap-3">
                <h2 className="font-heading text-lg font-bold tracking-tight text-muted-foreground">
                  Other
                </h2>
                <span className="text-xs text-muted-foreground">{leftovers.length}</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                {leftovers.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    pending={pendingId === game.id}
                    onAdd={addGame}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}
