-- Last line of defence under the API's state machine: even a raw SQL write cannot skip a step,
-- leave the status set, change locked content, reuse a version or rewrite history.
-- (Triggers, because SQLite cannot add CHECK constraints to existing tables.)
CREATE TRIGGER `items_insert_guard` BEFORE INSERT ON `content_items`
WHEN NEW.`status` NOT IN ('draft','in_review','partially_approved','changes_requested','approved','published','deleted')
  OR NEW.`version` < 1 OR NEW.`revision` < 0
BEGIN
  SELECT RAISE(ABORT, 'content_items: invalid status, version or revision');
END;
--> statement-breakpoint
CREATE TRIGGER `items_update_guard` BEFORE UPDATE ON `content_items`
BEGIN
  SELECT RAISE(ABORT, 'content_items: every write must move version by exactly 1')
  WHERE NEW.`version` <> OLD.`version` + 1;
  SELECT RAISE(ABORT, 'content_items: published and deleted are final')
  WHERE OLD.`status` IN ('published','deleted');
  SELECT RAISE(ABORT, 'content_items: status change not allowed by the state machine')
  WHERE NEW.`status` <> OLD.`status` AND NOT (
       (OLD.`status` = 'draft' AND NEW.`status` IN ('in_review','deleted'))
    OR (OLD.`status` IN ('in_review','partially_approved','approved')
        AND NEW.`status` IN ('in_review','partially_approved','approved','changes_requested'))
    OR (OLD.`status` = 'changes_requested' AND NEW.`status` = 'in_review')
    OR (OLD.`status` IN ('in_review','partially_approved') AND NEW.`status` = 'draft')
    OR (OLD.`status` = 'approved' AND NEW.`status` = 'published')
  );
  SELECT RAISE(ABORT, 'content_items: content can only change in draft or changes requested')
  WHERE OLD.`status` NOT IN ('draft','changes_requested')
    AND (NEW.`title` IS NOT OLD.`title` OR NEW.`description` IS NOT OLD.`description`
      OR NEW.`asset_urls` IS NOT OLD.`asset_urls`);
  SELECT RAISE(ABORT, 'content_items: author and creation time never change')
  WHERE NEW.`author_id` IS NOT OLD.`author_id` OR NEW.`created_at` IS NOT OLD.`created_at`;
END;
--> statement-breakpoint
CREATE TRIGGER `audit_append_only` BEFORE UPDATE ON `audit_entries`
BEGIN
  SELECT RAISE(ABORT, 'audit_entries is append-only');
END;
--> statement-breakpoint
CREATE TRIGGER `reviews_append_only` BEFORE UPDATE ON `reviews`
BEGIN
  SELECT RAISE(ABORT, 'reviews is append-only');
END;
