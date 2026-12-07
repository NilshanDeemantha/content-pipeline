-- Content revision: shown to people as v1, v2... and moved only by submitting changed content.
ALTER TABLE `content_items` ADD `revision` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `content_items` ADD `edited` integer DEFAULT false NOT NULL;
--> statement-breakpoint
-- Backfill from the audit trail: count the submits that started a revision (the first one, or one
-- with an edit since the previous submit).
UPDATE `content_items` SET `revision` = (
  SELECT count(*) FROM `audit_entries` t
  WHERE t.`item_id` = `content_items`.`id` AND t.`type` = 'transition' AND t.`to_status` = 'in_review'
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
UPDATE `content_items` SET `edited` = true
WHERE `revision` > 0 AND EXISTS (
  SELECT 1 FROM `audit_entries` e
  WHERE e.`item_id` = `content_items`.`id` AND e.`type` = 'edit'
    AND e.`id` > (
      SELECT max(t.`id`) FROM `audit_entries` t
      WHERE t.`item_id` = e.`item_id` AND t.`type` = 'transition' AND t.`to_status` = 'in_review'
    )
);
