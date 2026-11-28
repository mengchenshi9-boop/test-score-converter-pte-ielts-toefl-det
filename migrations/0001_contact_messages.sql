-- Messages sent through the contact form (POST /api/contact). One table;
-- the preview and production environments each hold their own copy of the
-- database, so QA's test rows never reach visitors' messages.
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);
