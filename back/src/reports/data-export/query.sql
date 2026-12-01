-- Data Backup Report: one row per logged workstation backup/export.
--
-- RECOMMENDATION: retire this report. It printed the Workstation's local backup log; NXT has no user-run
-- export/backup feature (backups of the hosted DB are infrastructure), so there is nothing to log.
--
-- Legacy source: CDataBackupLog.vb getLogItems(), which ran
--   SELECT * FROM DataBackupLog WHERE Left(LogDate,10) >= From AND Left(LogDate,10) <= To
-- (columns used: LogDate, LogType, Description, UserName, OutputLocation).
--
-- TODO(data, gap:backup-log): no NXT table. This placeholder returns no rows. If the business needs the
--   report (e.g. legacy history migrated as read-only), replace it with:
--     SELECT DATE_FORMAT(LogDate, '%Y-%m-%d %H:%i') AS LoggedAt, LogType, Description, UserName, OutputLocation
--     FROM <backup log> WHERE LogDate >= ? AND LogDate < DATE_ADD(?, INTERVAL 1 DAY) ORDER BY LogDate, Id
--   and bind from / to in query.ts.

SELECT
    CAST(NULL AS CHAR) AS LoggedAt,         -- "YYYY-MM-DD HH:MM"
    CAST(NULL AS CHAR) AS LogType,
    CAST(NULL AS CHAR) AS Description,
    CAST(NULL AS CHAR) AS UserName,
    CAST(NULL AS CHAR) AS OutputLocation
FROM DUAL
WHERE FALSE
