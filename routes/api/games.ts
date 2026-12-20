import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, eq, sql } from "void/db";
import { games } from "@schema";
import { z } from "zod";

const bodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  url: z.string().trim().max(300).optional(),
});

export const POST = defineHandler.withValidator({ body: bodySchema })(async (c, { body }) => {
  const user = requireAuth(c);

  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${games.sortOrder}), 0)` })
    .from(games)
    .where(eq(games.userId, user.id));

  const [game] = await db
    .insert(games)
    .values({
      id: crypto.randomUUID(),
      userId: user.id,
      name: body.name,
      url: body.url ? body.url : null,
      sortOrder: Number(row?.max ?? 0) + 1,
    })
    .returning();

  return { game };
});
