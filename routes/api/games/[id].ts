import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, and, eq, isNull, ne, sql } from "void/db";
import { games } from "@schema";
import { purgeExpiredDeletedGames } from "../../../src/server/queries";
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

  if (body.name !== undefined) {
    const [clashing] = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.userId, user.id), eq(games.name, body.name), ne(games.id, id)));

    if (clashing) {
      return c.json({ error: `You already have a game called "${body.name}".` }, 409);
    }
  }

  const patch: GamePatch = {};

  if (body.name !== undefined) {
    patch.name = body.name;
  }

  if (body.url !== undefined) {
    patch.url = body.url || null;
  }

  const [game] = await db
    .update(games)
    .set(patch)
    .where(and(eq(games.id, id), eq(games.userId, user.id)))
    .returning();

  if (!game) {
    return c.notFound();
  }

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
