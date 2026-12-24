import { ArrowUpRight, Check, CircleNotch, Plus } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { GameIcon } from "./game-icon";
import type { Props } from "../../pages/discover.server";

type CatalogGame = Props["games"][number];

/** One catalog game: icon, name, full description, add/open actions. */
export function GameCard({
  game,
  pending,
  onAdd,
}: {
  game: CatalogGame;
  pending: boolean;
  onAdd: (game: CatalogGame) => Promise<void>;
}) {
  const live = game.inLibrary && !game.deleted;

  return (
    <article data-slot="card" className="flex flex-col p-4">
      <div className="flex items-start gap-3">
        <GameIcon icon={game.icon} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="font-heading truncate text-base font-bold tracking-tight">{game.name}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{game.description}</p>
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
          <Button
            size="sm"
            variant="outline"
            render={
              <a
                href={game.url}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open ${game.name}`}
              />
            }
          >
            <ArrowUpRight className="size-3" aria-hidden="true" />
            <span>Open</span>
          </Button>
        )}
      </div>
    </article>
  );
}
