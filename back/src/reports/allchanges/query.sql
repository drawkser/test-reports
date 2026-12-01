-- All Changes (legacy RPT_ALLCHANGES, catalog report 58). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_AllChangesReport here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 58 (RPT_ALLCHANGES) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_AllChangesReport;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_AllChangesReport(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- TODO(procedure): which legacy audit tables the procedure unions (indexaudit, RcvAudit, ...) decides which
-- NXT audit tables to read; legacy audit history was not migrated.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(la.CreatedAt, '%Y-%m-%d %H:%i') AS ChangeDate, 'Index' AS Source, lr.DocNo AS RecordKey,
--          u.Username AS UserName, 'Description' AS FieldChanged, NULL AS OriginalValue, la.DescriptionChanges AS NewValue
--   FROM LandRecordAudits la
--   JOIN LandRecords lr ON lr.Id = la.LandRecordId
--   LEFT JOIN Users u ON u.Id = la.UserId
--   WHERE la.IsEdit = 1 AND la.CreatedAt >= ? AND la.CreatedAt < DATE_ADD(?, INTERVAL 1 DAY)
--   UNION ALL
--   -- RcvReceiptAudits flattened with JSON_TABLE, as in ledger-receipt-audit-dept/query.sql
--   ORDER BY ChangeDate

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns unknown; guessed as a union of index and receipt audit rows.
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS ChangeDate,     -- text
    NULL AS Source,         -- text
    NULL AS RecordKey,      -- text
    NULL AS UserName,       -- text
    NULL AS FieldChanged,   -- text
    NULL AS OriginalValue,  -- text
    NULL AS NewValue        -- text
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
