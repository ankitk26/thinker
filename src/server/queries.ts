import { requireAuth } from "void/auth";
import { and, asc, db, eq, inArray, isNotNull, isNull, lt, sql } from "void/db";
import { userTable } from "@auth-schema";
import { catalogGames, games, plays } from "@schema";
import { localDay, shiftDay, shiftMonthPrefix } from "../lib/days";

type RequestContext = Parameters<typeof requireAuth>[0];

/** How long a deleted game's play history is kept before it is purged. */
export const RETENTION_DAYS = 30;

/**
 * Library-row columns resolved against the shared catalog entry. The row
 * stores only overrides ('' name = no rename; null url = use the shared url),
 * so ten thousand users adding Wordle share one canonical row.
 */
const gameColumns = {
  id: games.id,
  catalogGameId: games.catalogGameId,
  name: sql<string>`case when ${games.name} = '' then ${catalogGames.name} else ${games.name} end`,
  url: sql<string | null>`coalesce(${games.url}, ${catalogGames.url})`,
  icon: catalogGames.icon,
};

function gameRows() {
  return db
    .select(gameColumns)
    .from(games)
    .leftJoin(catalogGames, eq(games.catalogGameId, catalogGames.id));
}

/** One resolved library row by id, scoped to the user. */
export function selectResolvedGame(gameId: string, userId: string) {
  return gameRows().where(and(eq(games.id, gameId), eq(games.userId, userId)));
}

/**
 * The day the user started using the app: the day their first game was created
 * (soft-deleted games still count, so this never moves), or account creation.
 */
export async function loadStartDay(userId: string): Promise<string> {
  const [firstGame] = await db
    .select({ createdAt: sql<string | null>`min(${games.createdAt})` })
    .from(games)
    .where(eq(games.userId, userId));

  if (firstGame?.createdAt) {
    return firstGame.createdAt.slice(0, 10);
  }

  const [account] = await db
    .select({ createdAt: userTable.createdAt })
    .from(userTable)
    .where(eq(userTable.id, userId));

  return account ? localDay(new Date(account.createdAt)) : localDay();
}

/**
 * The earliest day logs can be added or edited: the first day of the month
 * before the month the user started in. Everything since is editable.
 */
export async function earliestEditableDay(userId: string): Promise<string> {
  const startMonth = (await loadStartDay(userId)).slice(0, 7);

  return `${shiftMonthPrefix(startMonth, -1)}-01`;
}

const devGames = [
  { name: "Wordle", url: "https://www.nytimes.com/games/wordle/index.html" },
  { name: "Spelling Bee", url: "https://www.nytimes.com/games/spellingbee/" },
  { name: "Connections", url: "https://www.nytimes.com/games/connections" },
  { name: "The Mini", url: "https://www.nytimes.com/crosswords/game/mini" },
];

const devGameNames = new Set(devGames.map((game) => game.name));

function selectGames(userId: string) {
  return gameRows()
    .where(and(eq(games.userId, userId), isNull(games.deletedAt)))
    .orderBy(asc(games.sortOrder), asc(games.id));
}

function selectPlays(userId: string) {
  return db
    .select({ gameId: plays.gameId, day: plays.day, status: plays.status })
    .from(plays)
    .innerJoin(games, eq(plays.gameId, games.id))
    .where(and(eq(plays.userId, userId), isNull(games.deletedAt)));
}

/**
 * Permanently removes soft-deleted games whose 30-day retention window has
 * passed, along with their play history. Called lazily on page loads.
 */
export async function purgeExpiredDeletedGames(userId: string) {
  const expired = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        eq(games.userId, userId),
        isNotNull(games.deletedAt),
        lt(games.deletedAt, sql`datetime('now', ${`-${RETENTION_DAYS} days`})`),
      ),
    );

  if (expired.length === 0) {
    return;
  }

  const ids = expired.map((game) => game.id);

  await db.delete(plays).where(inArray(plays.gameId, ids));
  await db.delete(games).where(inArray(games.id, ids));
}

/**
 * Same purge across every user. Meant for the daily cron job in
 * crons/purge-deleted-games.ts; safe to run repeatedly (idempotent).
 */
export async function purgeAllExpiredDeletedGames() {
  const expired = await db
    .select({ id: games.id })
    .from(games)
    .where(
      and(
        isNotNull(games.deletedAt),
        lt(games.deletedAt, sql`datetime('now', ${`-${RETENTION_DAYS} days`})`),
      ),
    );

  if (expired.length === 0) {
    return;
  }

  const ids = expired.map((game) => game.id);

  await db.delete(plays).where(inArray(plays.gameId, ids));
  await db.delete(games).where(inArray(games.id, ids));
}

function devPlayStatus(offset: number, gameIndex: number): "completed" | "played" {
  return (offset + gameIndex) % 4 === 0 ? "played" : "completed";
}

async function ensureDevData(userId: string) {
  if (!import.meta.env.DEV) {
    return;
  }

  // Dev games come from the curated catalog when it has them.
  const curated = await db
    .select({ id: catalogGames.id, name: catalogGames.name })
    .from(catalogGames)
    .where(eq(catalogGames.curated, true));

  const curatedByName = new Map(curated.map((row) => [row.name, row.id]));

  const existing = await selectGames(userId);
  const existingNames = new Set(existing.map((game) => game.name));

  const missing = devGames.filter(
    (game) => curatedByName.has(game.name) && !existingNames.has(game.name),
  );

  if (missing.length > 0) {
    await db
      .insert(games)
      .values(
        missing.map((game, index) => ({
          id: crypto.randomUUID(),
          userId,
          catalogGameId: curatedByName.get(game.name) ?? "",
          name: "",
          sortOrder: existing.length + index + 1,
        })),
      )
      .onConflictDoNothing();
  }

  const today = localDay();

  const [existingPastPlay] = await db
    .select({ id: plays.id })
    .from(plays)
    .where(and(eq(plays.userId, userId), lt(plays.day, today)))
    .limit(1);

  if (existingPastPlay) {
    return;
  }

  const allGames = await selectGames(userId);
  const dummyGames = allGames.filter((game) => devGameNames.has(game.name));
  const maxOffset = 14;

  const devPlays = dummyGames.flatMap((game, gameIndex) =>
    Array.from({ length: maxOffset }, (_, index) => index + 1)
      .filter((offset) => (offset + gameIndex * 2) % 6 !== 0)
      .map((offset) => ({
        id: crypto.randomUUID(),
        userId,
        gameId: game.id,
        day: shiftDay(today, -offset),
        status: devPlayStatus(offset, gameIndex),
      })),
  );

  for (let index = 0; index < devPlays.length; index += 10) {
    await db
      .insert(plays)
      .values(devPlays.slice(index, index + 10))
      .onConflictDoNothing();
  }
}

/** Loads the games and all play history for the single home page. */
export async function loadHomeData(c: RequestContext) {
  const user = requireAuth(c, { throwRedirect: "/login" });
  await purgeExpiredDeletedGames(user.id);
  await ensureDevData(user.id);

  const [allGames, allPlays] = await Promise.all([selectGames(user.id), selectPlays(user.id)]);

  return {
    games: allGames,
    plays: allPlays,
    earliestEditableDay: await earliestEditableDay(user.id),
  };
}

/** Loads the games and all play history for the stats page. */
export async function loadStatsData(c: RequestContext) {
  const user = requireAuth(c, { throwRedirect: "/login" });
  await purgeExpiredDeletedGames(user.id);
  await ensureDevData(user.id);

  return { games: await selectGames(user.id), plays: await selectPlays(user.id) };
}

/** Loads only the game list for Manage. */
export async function loadManageData(c: RequestContext) {
  const user = requireAuth(c, { throwRedirect: "/login" });
  await purgeExpiredDeletedGames(user.id);
  await ensureDevData(user.id);

  return { games: await selectGames(user.id) };
}

/** Curated Discover games with the signed-in user's library state. */
export async function loadDiscoverData(c: RequestContext) {
  const user = requireAuth(c, { throwRedirect: "/login" });
  await purgeExpiredDeletedGames(user.id);

  const rows = await db
    .select({
      id: catalogGames.id,
      name: catalogGames.name,
      url: catalogGames.url,
      description: catalogGames.description,
      icon: catalogGames.icon,
      category: catalogGames.category,
      libraryId: games.id,
      libraryDeletedAt: games.deletedAt,
    })
    .from(catalogGames)
    .leftJoin(games, and(eq(games.catalogGameId, catalogGames.id), eq(games.userId, user.id)))
    .where(eq(catalogGames.curated, true))
    .orderBy(asc(catalogGames.name));

  return {
    games: rows.map((row) => ({
      id: row.id,
      name: row.name,
      url: row.url,
      description: row.description,
      icon: row.icon,
      category: row.category,
      inLibrary: row.libraryId !== null,
      deleted: row.libraryDeletedAt !== null,
    })),
  };
}
