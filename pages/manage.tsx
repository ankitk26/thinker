import { Link, useRouter } from "@void/react";
import { useState } from "react";
import { fetch } from "void/client";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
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
    <div className="app-shell">
      <AppOverlays />
      <Nav userName={user.name} />

      <main className="page-body">
        <section className="hero">
          <h1 className="hero-title">Manage games</h1>
        </section>

        <form
          className="panel add-site-panel"
          onSubmit={(event) => {
            void addGame(event);
          }}
        >
          <div className="add-site-fields">
            <Field>
              <FieldLabel>Game name</FieldLabel>
              <Input
                value={gameName}
                onChange={(e) => setGameName(e.target.value)}
                placeholder="Wordle"
                required
                maxLength={80}
              />
            </Field>
            <Field>
              <FieldLabel>Link</FieldLabel>
              <Input
                value={gameUrl}
                onChange={(e) => setGameUrl(e.target.value)}
                placeholder="https://nytimes.com/games/wordle"
                type="url"
                maxLength={300}
              />
            </Field>
            <button
              type="submit"
              className="btn add-site-btn"
              data-variant="solid"
              disabled={busy === "game"}
            >
              {busy === "game" ? "Adding…" : "Add game"}
            </button>
          </div>
          {error ? (
            <p className="form-alert" role="alert">
              {error}
            </p>
          ) : null}
        </form>

        {games.length === 0 ? (
          <section className="panel empty-panel">
            <h2 className="panel-title">No games yet</h2>
            <p className="panel-text">Add your first game above.</p>
          </section>
        ) : (
          <section className="panel game-list-panel">
            <ul className="manage-game-list">
              {games.map((game) => (
                <li className="manage-game-row" key={game.id}>
                  <span className="game-name">{game.name}</span>
                  <span className="manage-game-url" title={game.url ?? ""}>
                    {game.url ?? "no link"}
                  </span>
                  <div className="site-tools">
                    <GameDialog game={game} />
                    <button
                      type="button"
                      className="btn btn-ghost btn-tiny"
                      onClick={() => {
                        void deleteGame(game);
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="page-foot">
          Ready to play? Head back to <Link href="/">Today</Link>.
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
      <DialogTrigger className="btn btn-ghost btn-tiny" aria-label={`Edit ${game.name}`}>
        Edit
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent className="app-dialog">
        <div className="dialog-stack">
          <DialogTitle>Edit game</DialogTitle>
          <DialogDescription>Rename it or point at the right page.</DialogDescription>
        </div>
        <div className="dialog-stack">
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
          {saveError ? (
            <p className="form-alert" role="alert">
              {saveError}
            </p>
          ) : null}
        </div>
        <div className="dialog-row">
          <DialogClose>Cancel</DialogClose>
          <DialogClose
            data-variant="solid"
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
        </div>
      </DialogContent>
    </Dialog>
  );
}
