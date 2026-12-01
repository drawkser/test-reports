-- Count by Doc Type (legacy RPT_COUNT_BY_DOC_TYPE, catalog report 50). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of GetCountByDocType here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 50 (RPT_COUNT_BY_DOC_TYPE) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE GetCountByDocType;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL GetCountByDocType(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- TODO(procedure): which population is counted (receipt items by receipt date, or LandRecords by record date)
-- is decided by the procedure.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT ri.DocType, MAX(dt.InstrType) AS InstrType, COUNT(*) AS DocCount
--   FROM RcvReceiptItems ri
--   JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
--   LEFT JOIN DocTypes dt ON dt.Code = ri.DocType
--   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
--     AND ri.LandRecordId IS NOT NULL
--   GROUP BY ri.DocType
--   ORDER BY ri.DocType

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the report name (one row per document type with a
-- count).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS DocType,    -- text
    NULL AS InstrType,  -- text
    NULL AS DocCount    -- INT, totalled
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
