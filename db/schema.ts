import { sql } from "void/db";
import { integer, sqliteTable, text, uniqueIndex } from "void/schema-d1";
import { userTable } from "@auth-schema";

/** A website the user plays games on, e.g. "NYT Games" or "Bandle". */
export const gameSites = sqliteTable("game_sites", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => userTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  url: text("url"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

/** An individual game on a website, e.g. "Wordle". */
export const games = sqliteTable(
  "games",
  {
    id: text("id").primaryKey(),
    siteId: text("site_id")
      .notNull()
      .references(() => gameSites.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    url: text("url"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("games_site_name_idx").on(table.siteId, table.name)],
);

/** One row per user/game/day: did they win ('completed') or just play? */
export const plays = sqliteTable(
  "plays",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    gameId: text("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    day: text("day").notNull(), // YYYY-MM-DD in the user's local time
    status: text("status", { enum: ["completed", "played"] }).notNull(),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("plays_user_game_day_idx").on(table.userId, table.gameId, table.day)],
);
