import { requireAuth } from "void/auth";
import { db, asc, desc, eq } from "void/db";
import { games, plays } from "@schema";

/** Loads everything the signed-in user needs on the Today/History/Manage pages. */
export function loadUserData(c: Parameters<typeof requireAuth>[0]) {
  const user = requireAuth(c, { throwRedirect: "/login" });

  return loadDataFor(user.id, user.name);
}

export async function loadDataFor(userId: string, userName: string) {
  const allGames = await db
    .select()
    .from(games)
    .where(eq(games.userId, userId))
    .orderBy(asc(games.sortOrder), asc(games.id));

  const allPlays = await db
    .select()
    .from(plays)
    .where(eq(plays.userId, userId))
    .orderBy(desc(plays.day), desc(plays.updatedAt));

  return { user: { id: userId, name: userName }, games: allGames, plays: allPlays };
}
