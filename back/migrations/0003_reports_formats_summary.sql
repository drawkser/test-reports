-- Reports can now be stored as PDF and/or CSV and keep their summary (row count + totals).
ALTER TABLE reports ADD COLUMN formats TEXT; -- JSON array, e.g. ["pdf","csv"]; NULL = legacy rows (CSV only)
ALTER TABLE reports ADD COLUMN summary TEXT; -- JSON { rows, totals: [{ label, value }] }
