import { Link, useRouter } from "@void/react";
import { useState } from "react";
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
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { Props } from "./manage.server";
import { Nav } from "../src/components/nav";
import { AppOverlays } from "../src/components/app-overlays";
import { confirm } from "../src/components/overlays";
import "./style.css";

type GameRow = Props["games"][number];

export default function ManagePage({ user, games }: Props) {
  const router = useRouter();
  const [gameName, setGameName] = useState("");
  const [gameUrl, setGameUrl] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(key: string, work: () => Promise<void>) {
    setBusy(key);
    setError(null);

    try {
      await work();
      await router.refresh();
    } catch {
      setError("That didn't work. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function addGame(event: React.FormEvent) {
    event.preventDefault();

    if (!gameName.trim()) {
      return;
    }

    const name = gameName.trim();
    const url = gameUrl.trim();
    await run("game", async () => {
      await fetch("/api/games", {
        method: "POST",
        body: { name, url: url || undefined },
      });
    });
    setGameName("");
    setGameUrl("");
  }

  async function deleteGame(game: GameRow) {
    const ok = await confirm({
      title: `Delete ${game.name}?`,
      description: "Its play history goes with it. This can't be undone.",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
    });

    if (!ok) {
      return;
    }

    await run(`game:${game.id}`, async () => {
      await fetch(`/api/games/[id]`, { params: { id: game.id }, method: "DELETE" });
    });
  }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <AppOverlays />
      <Nav userName={user.name} />

      <main className="mx-auto w-full max-w-3xl px-4 pb-16">
        <section className="py-10">
          <h1 className="font-heading text-3xl font-bold uppercase tracking-tight">Manage games</h1>
        </section>

        <Card className="mb-4">
          <CardContent className="pt-6">
            <form
              onSubmit={(event) => {
                void addGame(event);
              }}
            >
              <FieldGroup className="sm:flex-row sm:items-end">
                <Field className="min-w-0 flex-1">
                  <FieldLabel>Game name</FieldLabel>
                  <Input
                    value={gameName}
                    onChange={(e) => setGameName(e.target.value)}
                    placeholder="Wordle"
                    required
                    maxLength={80}
                  />
                </Field>
                <Field className="min-w-0 flex-1">
                  <FieldLabel>Link</FieldLabel>
                  <Input
                    value={gameUrl}
                    onChange={(e) => setGameUrl(e.target.value)}
                    placeholder="https://nytimes.com/games/wordle"
                    type="url"
                    maxLength={300}
                  />
                </Field>
                <Button type="submit" disabled={busy === "game"}>
                  {busy === "game" ? "Adding…" : "Add game"}
                </Button>
              </FieldGroup>
              {error && <FieldError className="mt-4">{error}</FieldError>}
            </form>
          </CardContent>
        </Card>

        {games.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>No games yet</EmptyTitle>
              <EmptyDescription>Add your first game above.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Card>
            <CardContent className="p-0">
              <ul className="divide-y">
                {games.map((game) => (
                  <li className="flex items-center gap-3 p-4" key={game.id}>
                    <span className="min-w-0 flex-1 truncate font-medium">{game.name}</span>
                    <span
                      className="hidden max-w-64 truncate text-xs text-muted-foreground sm:inline"
                      title={game.url ?? ""}
                    >
                      {game.url ?? "no link"}
                    </span>
                    <div className="flex shrink-0 gap-1">
                      <GameDialog game={game} />
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          void deleteGame(game);
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <p className="mt-12 text-center text-sm text-muted-foreground">
          Ready to play? Head back to{" "}
          <Link href="/" className="underline underline-offset-4">
            Today
          </Link>
          .
        </p>
      </main>
    </div>
  );
}

function GameDialog({ game }: { game: GameRow }) {
  const router = useRouter();
  const [name, setName] = useState(game.name);
  const [url, setUrl] = useState(game.url ?? "");
  const [saveError, setSaveError] = useState<string | null>(null);

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" size="sm" aria-label={`Edit ${game.name}`} />}>
        Edit
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit game</DialogTitle>
          <DialogDescription>Rename it or point at the right page.</DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
          </Field>
          <Field>
            <FieldLabel>Link</FieldLabel>
            <Input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              type="url"
              maxLength={300}
            />
          </Field>
        </FieldGroup>
        {saveError && <FieldError>{saveError}</FieldError>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <DialogClose
            render={<Button />}
            action={async () => {
              if (!name.trim()) {
                setSaveError("Name can't be empty.");
                throw new Error("Name is required");
              }

              setSaveError(null);
              await fetch(`/api/games/[id]`, {
                params: { id: game.id },
                method: "PATCH",
                body: { name: name.trim(), url: url.trim() },
              });
              await router.refresh();
            }}
          >
            Save changes
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
