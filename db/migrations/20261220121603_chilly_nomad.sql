CREATE INDEX `games_user_sort_idx` ON `games` (`user_id`,`sort_order`);--> statement-breakpoint
CREATE INDEX `plays_user_day_status_idx` ON `plays` (`user_id`,`day`,`status`);