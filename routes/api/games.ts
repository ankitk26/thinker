import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { and, db, eq, lt, sql } from "void/db";
import type { SQL } from "void/db";
import { catalogGames, games, plays } from "@schema";
import { RETENTION_DAYS, selectResolvedGame } from "../../src/server/queries";
import { z } from "zod";

const urlSchema = z
  .string()
  .trim()
  .max(300)
  // Rendered as an <a href> in the app; only http(s) links are accepted so
  // javascript:/data: URLs can't be stored.
  .refine(
    (value) => value === "" || /^https?:\/\//i.test(value),
    "Link must start with http:// or https://",
  );

const bodySchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    url: urlSchema.optional(),
    catalogGameId: z.string().min(1).optional(),
  })
  .refine((body) => (body.catalogGameId !== undefined) !== (body.name !== undefined), {
    message: "Pass either catalogGameId or a name.",
  });

type Context = Parameters<typeof requireAuth>[0];

/**
 * Matching key for shared entries: case, spaces and hyphens don't count, so
 * "Break Ice" and "break-ice" land on one shared game.
 */
function sharedNameKey(name: string): string {
  return name.toLowerCase().replaceAll(" ", "").replaceAll("-", "");
}

type GameRestore = {
  deletedAt: null;
  sortOrder: SQL<number>;
  name?: string;
  url?: string | null;
};

const retentionCutoff = () => sql`datetime('now', ${`-${RETENTION_DAYS} days`})`;

async function nextSortOrder(userId: string) {
  return sql<number>`(select coalesce(max(${games.sortOrder}), 0) + 1 from ${games} where ${games.userId} = ${userId})`;
}

/**
 * Adds (or restores) the signed-in user's library row for a shared entry.
 * `nameOverride`/`urlOverride` are the user's own spellings from the add
 * form; they're stored on the row only, never on the shared entry.
 */
async function addToLibrary(
  c: Context,
  userId: string,
  catalogGameId: string,
  nameOverride: string | undefined,
  urlOverride: string | undefined,
) {
  const [shared] = await db
    .select({ id: catalogGames.id, name: catalogGames.name })
    .from(catalogGames)
    .where(eq(catalogGames.id, catalogGameId));

  if (!shared) {
    return c.json({ error: "That game doesn't exist." }, 404);
  }

  const nextSort = await nextSortOrder(userId);

  const [existing] = await db
    .select({ id: games.id, deletedAt: games.deletedAt })
    .from(games)
    .where(and(eq(games.userId, userId), eq(games.catalogGameId, catalogGameId)));

  if (existing && existing.deletedAt === null) {
    return c.json({ error: `"${shared.name}" is already in your library.` }, 409);
  }

  if (existing) {
    // Deleted within the retention window: restore it with its history.
    const [expired] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.id, existing.id), lt(games.deletedAt, retentionCutoff())));

    if (expired) {
      await db.delete(plays).where(eq(plays.gameId, existing.id));
      await db.delete(games).where(eq(games.id, existing.id));
    } else {
      const restore: GameRestore = { deletedAt: null, sortOrder: nextSort };

      if (nameOverride !== undefined) {
        restore.name = nameOverride;
      }

      if (urlOverride !== undefined) {
        restore.url = urlOverride || null;
      }

      await db.update(games).set(restore).where(eq(games.id, existing.id));

      const [game] = await selectResolvedGame(existing.id, userId);

      const restoredPlays = await db
        .select({ gameId: plays.gameId, day: plays.day, status: plays.status })
        .from(plays)
        .where(and(eq(plays.userId, userId), eq(plays.gameId, existing.id)));

      return { game, plays: restoredPlays };
    }
  }

  const gameId = crypto.randomUUID();

  await db.insert(games).values({
    id: gameId,
    userId,
    catalogGameId,
    name: nameOverride ?? "",
    url: urlOverride ?? null,
    sortOrder: nextSort,
  });

  const [game] = await selectResolvedGame(gameId, userId);

  return { game };
}

export const POST = defineHandler.withValidator({ body: bodySchema })(async (c, { body }) => {
  const user = requireAuth(c);

  if (body.catalogGameId !== undefined) {
    return addToLibrary(c, user.id, body.catalogGameId, undefined, undefined);
  }

  // Custom add: reuse the shared entry another user already brought under
  // this name, or create it once here. The user's own spelling becomes a
  // row-level name override when it differs from the shared name.
  const name = body.name;

  if (name === undefined) {
    return c.json({ error: "A game name is required." }, 400);
  }

  const key = sharedNameKey(name);

  let [shared] = await db
    .select({ id: catalogGames.id, name: catalogGames.name })
    .from(catalogGames)
    .where(sql`lower(replace(replace(${catalogGames.name}, ' ', ''), '-', '')) = ${key}`);

  if (!shared) {
    [shared] = await db
      .insert(catalogGames)
      .values({ id: crypto.randomUUID(), name, url: body.url ? body.url : null })
      .returning({ id: catalogGames.id, name: catalogGames.name });
  }

  const nameOverride = shared.name === name ? undefined : name;

  return addToLibrary(c, user.id, shared.id, nameOverride, body.url);
});
