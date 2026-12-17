-- zyreny.com D1 schema: views & likes counters with deduplication

CREATE TABLE IF NOT EXISTS counters (
  id TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0,
  likes INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS views_seen (
  id TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (id, visitor_hash)
);

CREATE INDEX IF NOT EXISTS idx_views_seen_expires ON views_seen (expires_at);

CREATE TABLE IF NOT EXISTS likes_seen (
  id TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (id, visitor_hash)
);
