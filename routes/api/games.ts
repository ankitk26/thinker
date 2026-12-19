import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, and, eq, sql } from "void/db";
import { gameSites, games } from "@schema";
import { z } from "zod";

export const POST = defineHandler.withValidator({
  body: z.object({
    siteId: z.string().min(1),
    name: z.string().trim().min(1).max(80),
    url: z.string().trim().max(300).optional(),
  }),
})(async (c, { body }) => {
  const user = requireAuth(c);
  const [site] = await db
    .select()
    .from(gameSites)
    .where(and(eq(gameSites.id, body.siteId), eq(gameSites.userId, user.id)));
  if (!site) {
    return c.notFound();
  }
  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${games.sortOrder}), 0)` })
    .from(games)
    .where(eq(games.siteId, site.id));
  const [game] = await db
    .insert(games)
    .values({
      id: crypto.randomUUID(),
      siteId: site.id,
      userId: user.id,
      name: body.name,
      url: body.url ? body.url : null,
      sortOrder: Number(row?.max ?? 0) + 1,
    })
    .returning();
  return { game };
});
