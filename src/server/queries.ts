import { requireAuth } from "void/auth";
import { and, asc, db, eq, inArray, isNotNull, isNull, lt, sql } from "void/db";
import { userTable } from "@auth-schema";
import { games, plays } from "@schema";
import { localDay, shiftDay, shiftMonthPrefix } from "../lib/days";

type RequestContext = Parameters<typeof requireAuth>[0];

/** How long a deleted game's play history is kept before it is purged. */
export const RETENTION_DAYS = 30;

const gameColumns = {
  id: games.id,
  name: games.name,
  url: games.url,
};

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
  return db
    .select(gameColumns)
    .from(games)
    .where(and(eq(games.userId, userId), isNull(games.deletedAt)))
    .orderBy(asc(games.sortOrder), asc(games.id));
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

  const existing = await selectGames(userId);
  const existingNames = new Set(existing.map((game) => game.name));
  const missing = devGames.filter((game) => !existingNames.has(game.name));

  if (missing.length > 0) {
    await db
      .insert(games)
      .values(
        missing.map((game, index) => ({
          id: crypto.randomUUID(),
          userId,
          name: game.name,
          url: game.url,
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

  const [allGames, allPlays] = await Promise.all([
    selectGames(user.id),
    db
      .select({ gameId: plays.gameId, day: plays.day, status: plays.status })
      .from(plays)
      .innerJoin(games, eq(plays.gameId, games.id))
      .where(and(eq(plays.userId, user.id), isNull(games.deletedAt))),
  ]);

  return {
    userName: user.name,
    games: allGames,
    plays: allPlays,
    earliestEditableDay: await earliestEditableDay(user.id),
  };
}

/** Loads only the game list for Manage. */
export async function loadManageData(c: RequestContext) {
  const user = requireAuth(c, { throwRedirect: "/login" });
  await purgeExpiredDeletedGames(user.id);
  await ensureDevData(user.id);

  return { userName: user.name, games: await selectGames(user.id) };
}
