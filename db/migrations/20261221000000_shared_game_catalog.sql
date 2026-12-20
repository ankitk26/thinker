-- void:allow-destructive
-- Hand-written instead of `void db generate`. D1 keeps PRAGMA foreign_keys on
-- (the OFF pragma drizzle writes is a no-op inside D1's migration
-- transaction), so a generated rebuild of `games` would DROP TABLE and
-- cascade-delete every play row. This migration only adds; it never drops a
-- table that other tables reference. The only removal is an index; no data.
-- void:allow-destructive
CREATE TABLE `catalog_games` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`url` text,
	`description` text,
	`icon` text,
	`curated` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL
);--> statement-breakpoint
CREATE UNIQUE INDEX `catalog_games_name_unique` ON `catalog_games` (`name`);--> statement-breakpoint
-- Plain ADD COLUMN with an inline FK: no table rebuild, so plays survive.
ALTER TABLE `games` ADD COLUMN `catalog_game_id` text REFERENCES `catalog_games`(`id`) ON UPDATE no action ON DELETE restrict;--> statement-breakpoint
-- Backfill: every pre-existing user game becomes a shared entry; rows that
-- share a name all point at that one entry.
INSERT OR IGNORE INTO `catalog_games` ("id", "name", "url", "description", "icon")
SELECT lower(hex(randomblob(16))), "name", max("url"), '', '' FROM `games` GROUP BY "name";--> statement-breakpoint
UPDATE `games` SET `catalog_game_id` = (SELECT `id` FROM `catalog_games` WHERE `catalog_games`.`name` = `games`.`name`);--> statement-breakpoint
-- With the '' "no override" sentinel a user's catalog rows all share one name
-- value, so the old (user_id, name) uniqueness now blocks adding two
-- different catalog games; per-game uniqueness moves to the catalog FK.
DROP INDEX `games_user_name_idx`;--> statement-breakpoint
-- One library row per shared game per user; NULLs never conflict in SQLite.
CREATE UNIQUE INDEX `games_user_catalog_idx` ON `games` (`user_id`,`catalog_game_id`);
