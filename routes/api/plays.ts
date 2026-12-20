import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { and, db, eq, exists, isNull, sql } from "void/db";
import { games, plays } from "@schema";
import { earliestEditableDay } from "../../src/server/queries";
import { z } from "zod";

const bodySchema = z.object({
  gameId: z.string().min(1),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  // null clears today's mark, otherwise set the status
  status: z.enum(["completed", "played"]).nullable(),
});

export const PUT = defineHandler.withValidator({ body: bodySchema })(async (c, { body }) => {
  const user = requireAuth(c);

  // Logs are editable within the 30-day backfill window before the user
  // started and for every day since; anything earlier is read-only.
  if (body.day < (await earliestEditableDay(user.id))) {
    return c.json({ error: "Logs can't be added that far back." }, 400);
  }

  if (body.status === null) {
    const ownsGame = exists(
      db
        .select({ one: sql`1` })
        .from(games)
        .where(and(eq(games.id, body.gameId), eq(games.userId, user.id), isNull(games.deletedAt))),
    );

    await db
      .delete(plays)
      .where(
        and(
          eq(plays.userId, user.id),
          eq(plays.gameId, body.gameId),
          eq(plays.day, body.day),
          ownsGame,
        ),
      );

    return { ok: true, status: null };
  }

  const result = await db.run(sql`
    insert into plays (id, user_id, game_id, day, status)
    select ${crypto.randomUUID()}, ${user.id}, ${body.gameId}, ${body.day}, ${body.status}
    where exists (
      select 1 from games where id = ${body.gameId} and user_id = ${user.id} and deleted_at is null
    )
    on conflict (user_id, game_id, day) do update set
      status = excluded.status,
      updated_at = datetime('now')
  `);

  if (result.meta.changes === 0) {
    return c.notFound();
  }

  return { ok: true, status: body.status };
});
