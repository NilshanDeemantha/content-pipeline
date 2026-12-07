-- A review belongs to the content revision it was made on; only reviews of the current revision count.
ALTER TABLE `reviews` ADD `revision` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
-- The append-only guard (0004) is lifted only for this one-off backfill, then restored.
DROP TRIGGER `reviews_append_only`;
--> statement-breakpoint
-- Backfill: the revision in force when the review was made = the revision-starting submits before it
-- (same rule as 0003: the first submit, or one with an edit since the previous submit).
UPDATE `reviews` SET `revision` = (
  SELECT count(*) FROM `audit_entries` t
  WHERE t.`item_id` = `reviews`.`item_id` AND t.`type` = 'transition' AND t.`to_status` = 'in_review'
    AND t.`created_at` <= `reviews`.`created_at`
    AND (
      NOT EXISTS (
        SELECT 1 FROM `audit_entries` p
        WHERE p.`item_id` = t.`item_id` AND p.`id` < t.`id` AND p.`type` = 'transition' AND p.`to_status` = 'in_review'
      )
      OR EXISTS (
        SELECT 1 FROM `audit_entries` e
        WHERE e.`item_id` = t.`item_id` AND e.`type` = 'edit' AND e.`id` < t.`id`
          AND e.`id` > (
            SELECT max(p.`id`) FROM `audit_entries` p
            WHERE p.`item_id` = t.`item_id` AND p.`id` < t.`id` AND p.`type` = 'transition' AND p.`to_status` = 'in_review'
          )
      )
    )
);
--> statement-breakpoint
CREATE TRIGGER `reviews_append_only` BEFORE UPDATE ON `reviews`
BEGIN
  SELECT RAISE(ABORT, 'reviews is append-only');
END;
