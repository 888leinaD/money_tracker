ALTER TABLE `transactions` ADD `place` text;--> statement-breakpoint
ALTER TABLE `transactions` ADD `note` text;--> statement-breakpoint
UPDATE `transactions` SET `place` = `title` WHERE `title` <> (SELECT `name` FROM `categories` WHERE `categories`.`id` = `transactions`.`category_id`);
