-- One row per generated report file (stored in R2 under reports/<file_id>.csv).
CREATE TABLE reports (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	report TEXT NOT NULL,
	params TEXT NOT NULL,
	created_at TEXT NOT NULL,
	file_id TEXT NOT NULL UNIQUE,
	file_url TEXT NOT NULL
);
