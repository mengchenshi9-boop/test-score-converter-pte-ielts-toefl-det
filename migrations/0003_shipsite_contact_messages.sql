-- The contact form's store, in the shipsite_* table the platform contract
-- names: one row per submission, with the page it was sent from and the
-- submission itself as JSON. Replaces the ad-hoc contact_messages table
-- (migration 0001); the Worker writes only this table now.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);
