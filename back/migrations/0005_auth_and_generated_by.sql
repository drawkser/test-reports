-- Who generated each report (NXT username).
ALTER TABLE reports ADD COLUMN generated_by TEXT;

-- Failed login counter per IP + username, to slow down password guessing.
CREATE TABLE IF NOT EXISTS auth_failures (
	key TEXT PRIMARY KEY,
	failures INTEGER NOT NULL,
	window_start INTEGER NOT NULL -- unix seconds
);
