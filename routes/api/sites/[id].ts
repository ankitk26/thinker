import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, and, eq } from "void/db";
import { gameSites } from "@schema";
import { z } from "zod";

export const PATCH = defineHandler.withValidator({
  body: z.object({
    name: z.string().trim().min(1).max(80).optional(),
    url: z.string().trim().max(300).optional(),
  }),
})(async (c, { body }) => {
  const user = requireAuth(c);
  const { id } = c.req.param();
  const [site] = await db
    .select()
    .from(gameSites)
    .where(and(eq(gameSites.id, id), eq(gameSites.userId, user.id)));
  if (!site) {
    return c.notFound();
  }
  const patch: Partial<{ name: string; url: string | null }> = {};
  if (body.name !== undefined) {
    patch.name = body.name;
  }
  if (body.url !== undefined) {
    patch.url = body.url || null;
  }
  await db.update(gameSites).set(patch).where(eq(gameSites.id, id));
  return { ok: true };
});

export const DELETE = defineHandler(async (c) => {
  const user = requireAuth(c);
  const { id } = c.req.param();
  await db.delete(gameSites).where(and(eq(gameSites.id, id), eq(gameSites.userId, user.id)));
  return { ok: true };
});
