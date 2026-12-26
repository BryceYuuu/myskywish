-- Only index rows the public feed, unread badge and dispatcher can actually use.
create index ideas_approved_by_id on private.ideas (id) where status = 'approved';
create index notifications_unread_owner on private.notifications (user_id) where read_at is null;
create index notification_outbox_ready on private.notification_outbox (available_at)
  where completed_at is null and attempts < 5;

-- The primary key has user_id between idea_id and kind. The public view counts
-- each kind independently for each wish, without filtering by user.
create index reactions_idea_kind on private.reactions (idea_id, kind);
