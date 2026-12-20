import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, and, eq, isNull, ne, or, sql } from "void/db";
import { catalogGames, games } from "@schema";
import { purgeExpiredDeletedGames, selectResolvedGame } from "../../../src/server/queries";
import { z } from "zod";

type GamePatch = Partial<Pick<typeof games.$inferInsert, "name" | "url">>;

const urlSchema = z
  .string()
  .trim()
  .max(300)
  // Rendered as an <a href> in the app; only http(s) links are accepted so
  // javascript:/data: URLs can't be stored. Empty string clears the link.
  .refine(
    (value) => value === "" || /^https?:\/\//i.test(value),
    "Link must start with http:// or https://",
  );

export const PATCH = defineHandler.withValidator({
  body: z.object({
    name: z.string().trim().min(1).max(80).optional(),
    url: urlSchema.optional(),
  }),
})(async (c, { body }) => {
  const user = requireAuth(c);
  const { id } = c.req.param();

  const [target] = await selectResolvedGame(id, user.id);

  if (!target) {
    return c.notFound();
  }

  if (body.name !== undefined) {
    // Clash against other rows' override names and shared names alike.
    const [clashing] = await db
      .select({ id: games.id })
      .from(games)
      .leftJoin(catalogGames, eq(games.catalogGameId, catalogGames.id))
      .where(
        and(
          eq(games.userId, user.id),
          ne(games.id, id),
          or(eq(games.name, body.name), eq(catalogGames.name, body.name)),
        ),
      );

    if (clashing) {
      return c.json({ error: `You already have a game called "${body.name}".` }, 409);
    }
  }

  const patch: GamePatch = {};

  if (body.name !== undefined) {
    patch.name = body.name;
  }

  if (body.url !== undefined) {
    // '' is a stored override meaning "no link"; null means "use the shared url".
    patch.url = body.url;
  }

  await db
    .update(games)
    .set(patch)
    .where(and(eq(games.id, id), eq(games.userId, user.id)));

  const [game] = await selectResolvedGame(id, user.id);

  return { game };
});

export const DELETE = defineHandler(async (c) => {
  const user = requireAuth(c);
  const { id } = c.req.param();

  // Soft delete: the game leaves the log right away, but its history is kept
  // for RETENTION_DAYS so it can be restored by re-adding the same game.
  await db
    .update(games)
    .set({ deletedAt: sql`datetime('now')` })
    .where(and(eq(games.id, id), eq(games.userId, user.id), isNull(games.deletedAt)));

  await purgeExpiredDeletedGames(user.id);

  return { ok: true };
});
