-- One row per "Create record" click. Each click also stores a CSV in R2.
CREATE TABLE clicks (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	created_at TEXT NOT NULL,
	file_id TEXT NOT NULL UNIQUE,
	file_url TEXT NOT NULL
);
