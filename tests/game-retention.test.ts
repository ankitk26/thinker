import { afterEach, beforeAll, expect, it } from "vite-plus/test";
import { createTestEnv } from "void/testing";
import type { TestEnv } from "void/testing";
import { db, eq, sql } from "void/db";
import { userTable } from "@auth-schema";
import { catalogGames, games, plays } from "@schema";
import {
  earliestEditableDay,
  purgeAllExpiredDeletedGames,
  purgeExpiredDeletedGames,
} from "../src/server/queries";

let t: TestEnv;

beforeAll(async () => {
  t = await createTestEnv();
});

afterEach(() => t.reset());

/** Backdated SQL timestamps so the tests don't rot as "now" moves. */
const daysAgo = (days: number) => sql`datetime('now', ${`-${days} days`})`;
const at = (timestamp: string) => sql`${timestamp}`;

async function seedUser(id: string, createdAt?: Date) {
  await t.run(() =>
    db.insert(userTable).values({
      id,
      name: "Ada",
      email: `${id}@example.com`,
      emailVerified: true,
      image: null,
      createdAt: createdAt ?? new Date("2026-01-01T10:00:00"),
      updatedAt: createdAt ?? new Date("2026-01-01T10:00:00"),
    }),
  );
}

interface SeedGameOptions {
  id: string;
  userId: string;
  name: string;
  /** SQL timestamp expression for created_at; defaults to 60 days ago. */
  createdAt?: ReturnType<typeof sql>;
  /** SQL timestamp expression for deleted_at; omit for a live game. */
  deletedAt?: ReturnType<typeof sql>;
}

async function seedGame({ id, userId, name, createdAt, deletedAt }: SeedGameOptions) {
  // Every library row points at a shared catalog entry; the row keeps only
  // overrides ('' name = use the shared name).
  await t.run(() =>
    db.run(sql`
      insert into catalog_games (id, name, url, description, icon)
      values (${"cat-" + id}, ${name}, null, null, null)
    `),
  );
  await t.run(() =>
    db.run(sql`
      insert into games (id, user_id, catalog_game_id, name, sort_order, created_at, deleted_at)
      values (${id}, ${userId}, ${"cat-" + id}, '', 1, ${createdAt ?? daysAgo(60)}, ${deletedAt ?? null})
    `),
  );
}

async function seedPlay(id: string, userId: string, gameId: string, day: string) {
  await t.run(() => db.insert(plays).values({ id, userId, gameId, day, status: "completed" }));
}

async function playCount(gameId: string) {
  return t.run(() => db.$count(plays, eq(plays.gameId, gameId)));
}

async function gameNames() {
  const rows = await t.run(() =>
    db
      .select({
        name: sql<string>`case when ${games.name} = '' then ${catalogGames.name} else ${games.name} end`,
      })
      .from(games)
      .leftJoin(catalogGames, eq(games.catalogGameId, catalogGames.id))
      .orderBy(games.name),
  );

  return rows.map((row) => row.name);
}

it("purges soft-deleted games past the retention window, along with their plays", async () => {
  await seedUser("u1");
  await seedGame({ id: "g-live", userId: "u1", name: "Live" });
  await seedGame({
    id: "g-recent",
    userId: "u1",
    name: "Recent",
    deletedAt: daysAgo(5),
  });
  await seedGame({
    id: "g-old",
    userId: "u1",
    name: "Old",
    deletedAt: daysAgo(40),
  });
  await seedPlay("p-old-1", "u1", "g-old", "2026-10-01");
  await seedPlay("p-recent-1", "u1", "g-recent", "2026-12-01");

  await t.run(() => purgeAllExpiredDeletedGames());

  expect(await gameNames()).toEqual(["Live", "Recent"]);
  expect(await playCount("g-old")).toBe(0);
  expect(await playCount("g-recent")).toBe(1);
});

it("keeps a game deleted just inside the retention window", async () => {
  await seedUser("u2");
  await seedGame({
    id: "g-edge",
    userId: "u2",
    name: "Edge",
    deletedAt: daysAgo(29),
  });

  await t.run(() => purgeAllExpiredDeletedGames());

  expect(await gameNames()).toContain("Edge");
});

it("only purges games that belong to the given user", async () => {
  await seedUser("u3");
  await seedUser("u4");
  await seedGame({
    id: "g-u3-old",
    userId: "u3",
    name: "U3 Old",
    deletedAt: daysAgo(40),
  });
  await seedGame({
    id: "g-u4-old",
    userId: "u4",
    name: "U4 Old",
    deletedAt: daysAgo(40),
  });

  await t.run(() => purgeExpiredDeletedGames("u3"));

  expect(await gameNames()).toEqual(["U4 Old"]);
});

it("makes the month before the first game the earliest editable day", async () => {
  await seedUser("u5");
  await seedGame({
    id: "g-start",
    userId: "u5",
    name: "Starter",
    createdAt: at("2026-10-05 09:00:00"),
  });

  expect(await t.run(() => earliestEditableDay("u5"))).toBe("2026-09-01");
});

it("falls back to account creation when the user has no games", async () => {
  await seedUser("u6", new Date("2026-03-15T10:00:00"));

  expect(await t.run(() => earliestEditableDay("u6"))).toBe("2026-02-01");
});

it("anchors the start day to the first game even after it is deleted", async () => {
  await seedUser("u7");
  // The first game ever created is deleted; a later one is live. The start
  // day must stay anchored to the earliest creation, so the editable
  // window doesn't shift forward when a user deletes their oldest game.
  await seedGame({
    id: "g-first-deleted",
    userId: "u7",
    name: "First Deleted",
    createdAt: at("2026-05-01 08:00:00"),
    deletedAt: daysAgo(10),
  });
  await seedGame({
    id: "g-second-live",
    userId: "u7",
    name: "Second Live",
    createdAt: at("2026-08-01 08:00:00"),
  });

  expect(await t.run(() => earliestEditableDay("u7"))).toBe("2026-04-01");
});
