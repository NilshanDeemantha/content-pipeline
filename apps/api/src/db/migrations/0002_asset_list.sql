-- A campaign can have up to 3 assets: move the single asset_url into a JSON list.
ALTER TABLE `content_items` ADD `asset_urls` text DEFAULT '[]' NOT NULL;
--> statement-breakpoint
UPDATE `content_items` SET `asset_urls` = json_array(`asset_url`);
--> statement-breakpoint
ALTER TABLE `content_items` DROP COLUMN `asset_url`;
