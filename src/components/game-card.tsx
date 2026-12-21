import { ArrowUpRight, Check, CircleNotch, GameController, Plus } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { Props } from "../../pages/discover.server";

type CatalogGame = Props["games"][number];

/** One catalog game: icon, name, clamped description, add/open actions. */
export function GameCard({
  game,
  pending,
  onAdd,
}: {
  game: CatalogGame;
  pending: boolean;
  onAdd: (game: CatalogGame) => Promise<void>;
}) {
  const iconUrl = game.icon ?? "";

  // Reject protocol-relative URLs ("//host/x.svg"), which would inherit the
  // page scheme and can point anywhere.
  const iconLink =
    /^https?:\/\//i.test(iconUrl) || (iconUrl.startsWith("/") && !iconUrl.startsWith("//"));

  const live = game.inLibrary && !game.deleted;

  return (
    <article className="flex flex-col rounded-lg border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-muted">
          {iconLink ? (
            <img
              src={game.icon ?? undefined}
              alt=""
              loading="lazy"
              className="size-6 rounded-[4px]"
            />
          ) : (
            <GameController className="size-5 text-muted-foreground" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold tracking-tight">{game.name}</h3>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {game.description}
          </p>
        </div>
      </div>

      <div className="mt-auto flex items-center gap-2 pt-3">
        <Button
          size="sm"
          variant={live ? "secondary" : "outline"}
          disabled={live || pending}
          aria-label={live ? `${game.name} is in your library` : `Add ${game.name} to your library`}
          title={live ? "In your library" : pending ? "Adding…" : "Add to library"}
          onClick={() => {
            void onAdd(game);
          }}
        >
          {live ? (
            <Check aria-hidden="true" />
          ) : pending ? (
            <CircleNotch className="animate-spin" aria-hidden="true" />
          ) : (
            <Plus aria-hidden="true" />
          )}
          <span>{live ? "Added" : pending ? "Adding…" : "Add"}</span>
        </Button>
        {game.url && (
          <a
            href={game.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Open ${game.name}`}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Open
            <ArrowUpRight className="size-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
