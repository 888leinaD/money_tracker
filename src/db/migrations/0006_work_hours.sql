CREATE TABLE `work_days_off` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`day` integer NOT NULL,
	`type` text NOT NULL,
	`note` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `work_days_off_day` ON `work_days_off` (`day`);--> statement-breakpoint
CREATE TABLE `work_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`break_minutes` integer DEFAULT 0 NOT NULL,
	`note` text,
	`is_automatic` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX `work_entries_started_at` ON `work_entries` (`started_at`);