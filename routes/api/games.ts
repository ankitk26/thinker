import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, and, eq, sql } from "void/db";
import { gameSites, games } from "@schema";
import { z } from "zod";

const bodySchema = z.object({
  siteName: z.string().trim().min(1).max(80).optional(),
  name: z.string().trim().min(1).max(80),
  url: z.string().trim().max(300).optional(),
});

export const POST = defineHandler.withValidator({ body: bodySchema })(async (c, { body }) => {
  const user = requireAuth(c);

  // Games live in one implicit bucket unless a website name is given.
  const siteName = body.siteName ?? "Other";
  const wanted = siteName.toLowerCase();
  const [existing] = await db
    .select()
    .from(gameSites)
    .where(and(eq(gameSites.userId, user.id), sql`lower(${gameSites.name}) = ${wanted}`));
  let site = existing;
  if (!site) {
    const [row] = await db
      .select({ max: sql<number>`coalesce(max(${gameSites.sortOrder}), 0)` })
      .from(gameSites)
      .where(eq(gameSites.userId, user.id));
    const [created] = await db
      .insert(gameSites)
      .values({
        id: crypto.randomUUID(),
        userId: user.id,
        name: siteName,
        sortOrder: Number(row?.max ?? 0) + 1,
      })
      .returning();
    site = created;
  }
  const siteId = site.id;

  const [row] = await db
    .select({ max: sql<number>`coalesce(max(${games.sortOrder}), 0)` })
    .from(games)
    .where(eq(games.siteId, siteId));
  const [game] = await db
    .insert(games)
    .values({
      id: crypto.randomUUID(),
      siteId,
      userId: user.id,
      name: body.name,
      url: body.url ? body.url : null,
      sortOrder: Number(row?.max ?? 0) + 1,
    })
    .returning();
  return { game, siteName };
});
