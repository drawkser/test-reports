-- Fast per-report history (GET /reports/history?report=<id>).
CREATE INDEX IF NOT EXISTS reports_report_id ON reports (report, id);
