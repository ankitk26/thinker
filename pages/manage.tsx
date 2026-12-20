import { Link } from "@void/react";
import { useState } from "react";
import { PencilSimple, Trash } from "@phosphor-icons/react";
import { fetch } from "void/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import type { Props } from "./manage.server";
import { Nav } from "../src/components/nav";
import { AppOverlays } from "../src/components/app-overlays";
import { confirm } from "../src/components/overlays";
import "./style.css";

type GameRow = Props["games"][number];

export default function ManagePage({ userName, games }: Props) {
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
    <div className="min-h-svh bg-background text-foreground">
      <AppOverlays />
      <Nav userName={userName} />

      <main className="mx-auto w-full max-w-3xl px-4 pb-16">
        <section className="flex flex-wrap items-baseline justify-between gap-2 pb-6 pt-8 sm:pt-10">
          <h1 className="font-heading text-3xl font-bold uppercase tracking-tight">Manage games</h1>
          <Link
            href="/"
            prefetch="hover"
            className="text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Back to puzzle log
          </Link>
        </section>

        {error && (
          <p className="mb-4 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <p className="mb-4 text-xs text-muted-foreground">
          When you delete a game it leaves your log right away, but its progress is kept for 30 days
          — add it back within that window to restore it. After 30 days, its history is permanently
          deleted.
        </p>

        {rows.length === 0 ? (
          <section className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-6 py-14 text-center">
            <h2 className="font-heading text-base font-medium tracking-tight">No games yet</h2>
            <p className="text-sm text-muted-foreground">
              Add games from your{" "}
              <Link
                href="/"
                prefetch="hover"
                className="underline underline-offset-4 hover:text-foreground"
              >
                Puzzle log
              </Link>
              .
            </p>
          </section>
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
    </div>
  );
}

function EditGameDialog({ game, onSaved }: { game: GameRow; onSaved: (game: GameRow) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(game.name);
  const [url, setUrl] = useState(game.url ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      const { game: updated } = await fetch(`/api/games/[id]`, {
        params: { id: game.id },
        method: "PATCH",
        body: { name: trimmedName, url: url.trim() },
      });

      onSaved(updated);
      setOpen(false);
    } catch {
      setError("Couldn't save those changes. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);

        if (!next) {
          setName(game.name);
          setUrl(game.url ?? "");
          setError(null);
        }
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            aria-label={`Edit ${game.name}`}
          />
        }
      >
        <PencilSimple className="size-3.5" aria-hidden="true" />
        <span>Edit</span>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit game</DialogTitle>
          <DialogDescription>Rename it or update its link.</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            void submit(event);
          }}
          className="flex flex-col gap-4"
        >
          <FieldGroup>
            <Field>
              <FieldLabel>Name</FieldLabel>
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
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
