import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, and, eq } from "void/db";
import { games } from "@schema";
import { z } from "zod";

type GamePatch = Partial<Pick<typeof games.$inferInsert, "name" | "url">>;

export const PATCH = defineHandler.withValidator({
  body: z.object({
    name: z.string().trim().min(1).max(80).optional(),
    url: z.string().trim().max(300).optional(),
  }),
})(async (c, { body }) => {
  const user = requireAuth(c);
  const { id } = c.req.param();

  const [game] = await db
    .select()
    .from(games)
    .where(and(eq(games.id, id), eq(games.userId, user.id)));

  if (!game) {
    return c.notFound();
  }

  const patch: GamePatch = {};

  if (body.name !== undefined) {
    patch.name = body.name;
  }

  if (body.url !== undefined) {
    patch.url = body.url || null;
  }

  await db.update(games).set(patch).where(eq(games.id, id));

  return { ok: true };
});

export const DELETE = defineHandler(async (c) => {
  const user = requireAuth(c);
  const { id } = c.req.param();
  await db.delete(games).where(and(eq(games.id, id), eq(games.userId, user.id)));

  return { ok: true };
});
