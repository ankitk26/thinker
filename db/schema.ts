import { sql } from "void/db";
import { index, integer, sqliteTable, text, uniqueIndex } from "void/schema-d1";
import { userTable } from "@auth-schema";

/** An individual game, e.g. "Wordle". */
export const games = sqliteTable(
  "games",
  {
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
    /** Set when the user deletes the game; logs are purged 30 days later. */
    deletedAt: text("deleted_at"),
  },
  (table) => [
    uniqueIndex("games_user_name_idx").on(table.userId, table.name),
    index("games_user_sort_idx").on(table.userId, table.sortOrder),
  ],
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
  (table) => [
    uniqueIndex("plays_user_game_day_idx").on(table.userId, table.gameId, table.day),
    index("plays_user_day_status_idx").on(table.userId, table.day, table.status),
  ],
);
