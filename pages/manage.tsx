import { Link } from "@void/react";
import { useState } from "react";
import { Trash } from "@phosphor-icons/react";
import { fetch } from "void/client";
import { EditGameDialog } from "../src/components/edit-game-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Props } from "./manage.server";
import { confirm } from "../src/components/overlays";

type GameRow = Props["games"][number];

export default function ManagePage({ games }: Props) {
  const [rows, setRows] = useState(games);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function deleteGame(game: GameRow) {
    const ok = await confirm({
      title: `Delete ${game.name}?`,
      description:
        "It disappears from your puzzle log right away, but its history is kept for 30 days. Add it back within 30 days and the history returns — after that, all its progress is permanently deleted.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
    });

    if (!ok) {
      return;
    }

    setDeletingId(game.id);
    setError(null);

    try {
      await fetch(`/api/games/[id]`, { params: { id: game.id }, method: "DELETE" });
      setRows((prev) => prev.filter((row) => row.id !== game.id));
    } catch {
      setError("Couldn't delete that game. Try again.");
    } finally {
      setDeletingId(null);
    }
  }

  function updateGame(updated: GameRow) {
    setRows((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16">
      <section className="flex flex-wrap items-baseline justify-between gap-2 pb-2 pt-8 sm:pt-10">
        <div>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight">Manage games</h1>
          <p className="mt-0.5 text-sm font-semibold text-muted-foreground">
            Tidy up your library. Deleted games keep their progress for 30 days.
          </p>
        </div>
      </section>

      {error && (
        <p className="mb-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      <p className="mb-4 sr-only">
        When you delete a game it leaves your log right away, but its progress is kept for 30 days —
        add it back within that window to restore it. After 30 days, its history is permanently
        deleted.
      </p>

      {rows.length === 0 ? (
        <Empty className="px-6 py-14">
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
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {rows.map((game) => (
                <li key={game.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{game.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {game.url ?? "No link"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                    <EditGameDialog game={game} onSaved={updateGame} />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Delete ${game.name}`}
                      disabled={deletingId === game.id}
                      onClick={() => {
                        void deleteGame(game);
                      }}
                    >
                      <Trash className="size-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
