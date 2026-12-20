import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, and, eq, sql } from "void/db";
import { games, plays } from "@schema";
import { z } from "zod";

const bodySchema = z.object({
  gameId: z.string().min(1),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  // null clears today's mark, otherwise set the status
  status: z.enum(["completed", "played"]).nullable(),
});

export const PUT = defineHandler.withValidator({ body: bodySchema })(async (c, { body }) => {
  const user = requireAuth(c);

  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.id, body.gameId), eq(games.userId, user.id)));

  if (!game) {
    return c.notFound();
  }

  if (body.status === null) {
    await db
      .delete(plays)
      .where(
        and(eq(plays.userId, user.id), eq(plays.gameId, body.gameId), eq(plays.day, body.day)),
      );

    return { ok: true, status: null };
  }

  await db
    .insert(plays)
    .values({
      id: crypto.randomUUID(),
      userId: user.id,
      gameId: body.gameId,
      day: body.day,
      status: body.status,
    })
    .onConflictDoUpdate({
      target: [plays.userId, plays.gameId, plays.day],
      set: { status: body.status, updatedAt: sql`(datetime('now'))` },
    });

  return { ok: true, status: body.status };
});
