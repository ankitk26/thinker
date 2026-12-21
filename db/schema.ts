import { sql } from "void/db";
import { index, integer, sqliteTable, text, uniqueIndex } from "void/schema-d1";
import { userTable } from "@auth-schema";

/**
 * A shared game entry. Curated rows power the Discover page (description and
 * icon set); user-brought games land here too, so two users adding the same
 * game reuse a single entry instead of each storing its link and details.
 */
export const catalogGames = sqliteTable(
  "catalog_games",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    url: text("url"),
    description: text("description"),
    /** Link to the game's SVG icon, rendered on Discover. */
    icon: text("icon"),
    /** Broad bucket shown as filter chips on Discover (word, geography, …). */
    category: text("category"),
    /** Set for the seeded, pre-built games listed on Discover. */
    curated: integer("curated", { mode: "boolean" }).notNull().default(false),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [uniqueIndex("catalog_games_name_unique").on(table.name)],
);

/**
 * A user's library entry: a pointer to one shared game plus per-user state.
 * The shared entry owns the canonical name and url; a user's rename or link
 * edit is stored here as an override and wins through the coalesce in
 * queries. An empty `name` means "no override — use the shared name".
 */
export const games = sqliteTable(
  "games",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => userTable.id, { onDelete: "cascade" }),
    /** The shared entry this row points at; every row has one. */
    catalogGameId: text("catalog_game_id").references(() => catalogGames.id, {
      onDelete: "restrict",
    }),
    /** Rename override, or '' for "use the shared name". */
    name: text("name").notNull(),
    /** Link override; null means "use the shared url", '' clears the link. */
    url: text("url"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    /** Set when the user deletes the game; logs are purged 30 days later. */
    deletedAt: text("deleted_at"),
  },
  (table) => [
    // One library row per shared game per user; NULLs never conflict in SQLite.
    uniqueIndex("games_user_catalog_idx").on(table.userId, table.catalogGameId),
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
