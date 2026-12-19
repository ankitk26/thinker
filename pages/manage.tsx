import { Link, useRouter } from "@void/react";
import { useState } from "react";
import { fetch } from "void/client";
import type { Props } from "./manage.server";
import { Nav } from "../src/components/nav";
import { SproutPot } from "../src/components/sprout";
import "./style.css";

export default function ManagePage({ user, sites, games }: Props) {
  const router = useRouter();
  const [siteName, setSiteName] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [siteError, setSiteError] = useState<string | null>(null);

  const [gameDrafts, setGameDrafts] = useState<Record<string, { name: string; url: string }>>({});
  const [gameErrors, setGameErrors] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState<string | null>(null);

  function draftFor(siteId: string) {
    return gameDrafts[siteId] ?? { name: "", url: "" };
  }

  function setDraft(siteId: string, patch: Partial<{ name: string; url: string }>) {
    setGameDrafts((d) => ({ ...d, [siteId]: { ...draftFor(siteId), ...patch } }));
  }

  async function run(key: string, work: () => Promise<void>, onError: (m: string) => void) {
    setBusy(key);
    try {
      await work();
      await router.refresh();
    } catch (error) {
      onError(error instanceof Error && error.message ? error.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function addSite(event: React.FormEvent) {
    event.preventDefault();
    if (!siteName.trim()) {
      return;
    }
    await run(
      "site",
      async () => {
        await fetch("/api/sites", {
          method: "POST",
          body: { name: siteName.trim(), url: siteUrl.trim() || undefined },
        });
      },
      setSiteError,
    );
    setSiteName("");
    setSiteUrl("");
  }

  async function addGame(siteId: string, event: React.FormEvent) {
    event.preventDefault();
    const draft = draftFor(siteId);
    if (!draft.name.trim()) {
      return;
    }
    await run(
      `game:${siteId}`,
      async () => {
        await fetch("/api/games", {
          method: "POST",
          body: {
            siteId,
            name: draft.name.trim(),
            url: draft.url.trim() || undefined,
          },
        });
      },
      (m) => setGameErrors((e) => ({ ...e, [siteId]: m })),
    );
    setGameErrors((e) => ({ ...e, [siteId]: null }));
    setDraft(siteId, { name: "", url: "" });
  }

  function renameSite(id: string, current: string) {
    const name = prompt("Rename site", current);
    if (name === null || !name.trim() || name.trim() === current) {
      return;
    }
    void run(
      `site:${id}`,
      async () => {
        await fetch(`/api/sites/[id]`, {
          params: { id },
          method: "PATCH",
          body: { name: name.trim() },
        });
      },
      () => {},
    );
  }

  function deleteSite(site: { id: string; name: string; url: string | null }) {
    const count = games.filter((g) => g.siteId === site.id).length;
    const message = count
      ? `Delete "${site.name}" and its ${count} game${count === 1 ? "" : "s"}? This also removes their history.`
      : `Delete "${site.name}"?`;
    if (!confirm(message)) {
      return;
    }
    void run(
      `site:${site.id}`,
      async () => {
        await fetch(`/api/sites/[id]`, { params: { id: site.id }, method: "DELETE" });
      },
      () => {},
    );
  }

  function renameGame(id: string, current: string) {
    const name = prompt("Rename game", current);
    if (name === null || !name.trim() || name.trim() === current) {
      return;
    }
    void run(
      `game:${id}`,
      async () => {
        await fetch(`/api/games/[id]`, {
          params: { id },
          method: "PATCH",
          body: { name: name.trim() },
        });
      },
      () => {},
    );
  }

  function setGameUrl(id: string, current: string | null) {
    const url = prompt("Link to the game (opens in a new tab)", current ?? "");
    if (url === null) {
      return;
    }
    void run(
      `game:${id}`,
      async () => {
        await fetch(`/api/games/[id]`, {
          params: { id },
          method: "PATCH",
          body: { url: url.trim() },
        });
      },
      () => {},
    );
  }

  function deleteGame(game: { id: string; name: string }) {
    if (!confirm(`Delete "${game.name}" and its play history?`)) {
      return;
    }
    void run(
      `game:${game.id}`,
      async () => {
        await fetch(`/api/games/[id]`, { params: { id: game.id }, method: "DELETE" });
      },
      () => {},
    );
  }

  return (
    <div className="app-shell">
      <Nav userName={user.name}>
        <div className="page-head">
          <div>
            <h1 className="page-title">Manage games</h1>
            <p className="page-sub">Your sites and the games on each one.</p>
          </div>
        </div>
      </Nav>

      <main className="page-body">
        <form
          className="card add-site-card"
          onSubmit={(event) => {
            void addSite(event);
          }}
        >
          <h2 className="card-title">Add a website</h2>
          <div className="add-site-fields">
            <input
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              placeholder="Site name — e.g. New York Times Games"
              required
              maxLength={80}
            />
            <input
              value={siteUrl}
              onChange={(e) => setSiteUrl(e.target.value)}
              placeholder="Link (optional) — e.g. https://nytimes.com/games"
              type="url"
              maxLength={300}
            />
            <button type="submit" className="btn btn-primary" disabled={busy === "site"}>
              {busy === "site" ? "Adding…" : "Add site"}
            </button>
          </div>
          {siteError ? (
            <p className="form-alert" role="alert">
              {siteError}
            </p>
          ) : null}
        </form>

        {sites.length === 0 ? (
          <section className="card empty-card">
            <SproutPot className="sprout-ill" />
            <h2>No sites yet</h2>
            <p>Add your first game website above.</p>
          </section>
        ) : (
          <div className="site-list">
            {sites.map((site) => {
              const siteGames = games.filter((g) => g.siteId === site.id);
              const draft = draftFor(site.id);
              return (
                <section className="card site-card" key={site.id}>
                  <header className="site-head">
                    <h2 className="site-name">{site.name}</h2>
                    <div className="site-tools">
                      <button
                        type="button"
                        className="btn btn-ghost btn-tiny"
                        onClick={() => renameSite(site.id, site.name)}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-tiny btn-danger"
                        onClick={() => deleteSite(site)}
                      >
                        Delete
                      </button>
                    </div>
                  </header>

                  {siteGames.length === 0 ? (
                    <p className="site-empty">No games yet — add the first one below.</p>
                  ) : (
                    <ul className="manage-game-list">
                      {siteGames.map((game) => (
                        <li className="manage-game-row" key={game.id}>
                          <span className="game-name">{game.name}</span>
                          <span className="manage-game-url" title={game.url ?? ""}>
                            {game.url ?? "no link"}
                          </span>
                          <div className="site-tools">
                            <button
                              type="button"
                              className="btn btn-ghost btn-tiny"
                              onClick={() => renameGame(game.id, game.name)}
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-tiny"
                              onClick={() => setGameUrl(game.id, game.url)}
                            >
                              {game.url ? "Edit link" : "Add link"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-tiny btn-danger"
                              onClick={() => deleteGame(game)}
                            >
                              ✕
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    className="add-game-form"
                    onSubmit={(event) => {
                      void addGame(site.id, event);
                    }}
                  >
                    <input
                      value={draft.name}
                      onChange={(e) => setDraft(site.id, { name: e.target.value })}
                      placeholder="Game name — e.g. Wordle"
                      required
                      maxLength={80}
                    />
                    <input
                      value={draft.url}
                      onChange={(e) => setDraft(site.id, { url: e.target.value })}
                      placeholder="Link to the game (optional)"
                      type="url"
                      maxLength={300}
                    />
                    <button
                      type="submit"
                      className="btn btn-small"
                      disabled={busy === `game:${site.id}`}
                    >
                      {busy === `game:${site.id}` ? "Adding…" : "Add game"}
                    </button>
                  </form>
                  {gameErrors[site.id] ? (
                    <p className="form-alert" role="alert">
                      {gameErrors[site.id]}
                    </p>
                  ) : null}
                </section>
              );
            })}
          </div>
        )}

        <p className="page-foot">
          Ready to play? Head back to <Link href="/">Today</Link>.
        </p>
      </main>
    </div>
  );
}
