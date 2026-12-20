import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { and, db, eq, lt, sql } from "void/db";
import { games, plays } from "@schema";
import { RETENTION_DAYS } from "../../src/server/queries";
import { z } from "zod";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  // Rendered as an <a href> in the app; only http(s) links are accepted so
  // javascript:/data: URLs can't be stored.
  url: z
    .string()
    .trim()
    .max(300)
    .refine(
      (value) => value === "" || /^https?:\/\//i.test(value),
      "Link must start with http:// or https://",
    )
    .optional(),
});

export const POST = defineHandler.withValidator({ body: bodySchema })(async (c, { body }) => {
  const user = requireAuth(c);

  const [existing] = await db
    .select()
    .from(games)
    .where(and(eq(games.userId, user.id), eq(games.name, body.name)));

  if (existing && existing.deletedAt === null) {
    return c.json({ error: `You already have a game called "${body.name}".` }, 409);
  }

  if (existing) {
    // Deleted within the retention window: restore it with its old history.
    const [expired] = await db
      .select({ id: games.id })
      .from(games)
      .where(
        and(
          eq(games.id, existing.id),
          lt(games.deletedAt, sql`datetime('now', ${`-${RETENTION_DAYS} days`})`),
        ),
      );

    if (expired) {
      await db.delete(plays).where(eq(plays.gameId, existing.id));
      await db.delete(games).where(eq(games.id, existing.id));
    } else {
      const [restored] = await db
        .update(games)
        .set({
          deletedAt: null,
          url: body.url !== undefined ? body.url || null : existing.url,
          sortOrder: sql<number>`(select coalesce(max(${games.sortOrder}), 0) + 1 from ${games} where ${games.userId} = ${user.id})`,
        })
        .where(eq(games.id, existing.id))
        .returning();

      const restoredPlays = await db
        .select({ gameId: plays.gameId, day: plays.day, status: plays.status })
        .from(plays)
        .where(and(eq(plays.userId, user.id), eq(plays.gameId, existing.id)));

      return { game: restored, plays: restoredPlays };
    }
  }

  const [game] = await db
    .insert(games)
    .values({
      id: crypto.randomUUID(),
      userId: user.id,
      name: body.name,
      url: body.url ? body.url : null,
      sortOrder: sql<number>`(select coalesce(max(${games.sortOrder}), 0) + 1 from ${games} where ${games.userId} = ${user.id})`,
    })
    .returning();

  return { game };
});
