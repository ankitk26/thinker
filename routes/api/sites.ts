import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, eq, sql } from "void/db";
import { gameSites } from "@schema";
import { z } from "zod";

export const POST = defineHandler.withValidator({
  body: z.object({
    name: z.string().trim().min(1).max(80),
    url: z.string().trim().max(300).optional(),
  }),
})(async (c, { body }) => {
  const user = requireAuth(c);
  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${gameSites.sortOrder}), 0)` })
    .from(gameSites)
    .where(eq(gameSites.userId, user.id));
  const [site] = await db
    .insert(gameSites)
    .values({
      id: crypto.randomUUID(),
      userId: user.id,
      name: body.name,
      url: body.url ? body.url : null,
      sortOrder: Number(row?.max ?? 0) + 1,
    })
    .returning();
  return { site };
});
