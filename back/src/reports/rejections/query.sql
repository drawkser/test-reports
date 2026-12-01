-- Rejection Report (legacy RPT_REJECTIONS, catalog report 60). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_RejectionReport here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 60 (RPT_REJECTIONS) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_RejectionReport;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_RejectionReport(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(l.CreatedAt, '%Y-%m-%d') AS RejectionDate, 'Letter' AS Source, l.RejectLetterNumber AS Reference,
--          l.`From` AS Submitter, l.ReceivedBy AS RejectedBy, GROUP_CONCAT(lr.Reason SEPARATOR '; ') AS Reasons
--   FROM RejectionLetters l
--   LEFT JOIN RejectionLetterReasons lr ON lr.RejectionLetterId = l.Id
--   WHERE l.CreatedAt >= ? AND l.CreatedAt < DATE_ADD(?, INTERVAL 1 DAY)
--   GROUP BY l.Id
--   UNION ALL
--   SELECT DATE_FORMAT(m.RejectionDate, '%Y-%m-%d'), 'eRecording', CAST(m.PackageId AS CHAR), NULL, m.RejectedByUser,
--          GROUP_CONCAT(rr.Reason SEPARATOR '; ')
--   FROM RejectionManagers m
--   LEFT JOIN RejectionReasons rr ON rr.RejectionManagerId = m.Id
--   WHERE m.RejectionDate >= ? AND m.RejectionDate < DATE_ADD(?, INTERVAL 1 DAY)   -- binds from/to twice
--   GROUP BY m.Id
--   ORDER BY RejectionDate, Reference

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns unknown; guessed from the NXT rejection tables.
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS RejectionDate,  -- 'YYYY-MM-DD'
    NULL AS Source,         -- text
    NULL AS Reference,      -- text
    NULL AS Submitter,      -- text
    NULL AS RejectedBy,     -- text
    NULL AS Reasons         -- text
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
