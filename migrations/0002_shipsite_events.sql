-- The site's own metric events (page_view, task_start, task_complete): one
-- row per event. The Worker prunes rows older than 90 days; the index makes
-- that prune and any time-window read cheap.
CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT,
  occurred_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shipsite_events_occurred_at ON shipsite_events (occurred_at);
