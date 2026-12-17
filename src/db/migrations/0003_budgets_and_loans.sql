CREATE TABLE `budget_categories` (
	`budget_id` integer NOT NULL,
	`category_id` integer NOT NULL,
	PRIMARY KEY(`budget_id`, `category_id`),
	FOREIGN KEY (`budget_id`) REFERENCES `budgets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `budget_tags` (
	`budget_id` integer NOT NULL,
	`tag_id` integer NOT NULL,
	PRIMARY KEY(`budget_id`, `tag_id`),
	FOREIGN KEY (`budget_id`) REFERENCES `budgets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `budgets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`limit_cents` integer NOT NULL,
	`period` text NOT NULL,
	`starts_at` integer,
	`ends_at` integer,
	`tag_match` text DEFAULT 'any' NOT NULL,
	`is_default` integer DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE `loan_payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`loan_id` integer NOT NULL,
	`amount_cents` integer NOT NULL,
	`occurred_at` integer NOT NULL,
	FOREIGN KEY (`loan_id`) REFERENCES `loans`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `loan_payments_loan` ON `loan_payments` (`loan_id`);--> statement-breakpoint
CREATE TABLE `loans` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`direction` text NOT NULL,
	`person` text NOT NULL,
	`amount_cents` integer NOT NULL,
	`occurred_at` integer NOT NULL,
	`due_at` integer,
	`note` text
);
--> statement-breakpoint
ALTER TABLE `categories` ADD `is_fallback` integer DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE `categories` SET `is_fallback` = 1 WHERE `name` = 'Other';
