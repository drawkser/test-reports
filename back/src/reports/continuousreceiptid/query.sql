-- Continuous Receipt ID (legacy RPT_CONTINUOUSRECEIPTID, catalog report 67). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_ContinuousReceiptIDReport here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 67 (RPT_CONTINUOUSRECEIPTID) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_ContinuousReceiptIDReport;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_ContinuousReceiptIDReport(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- Migrated receipts keep their legacy numbers (RcvReceipts.CcsId links to the legacy id).
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT r.ReceiptNumber, DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay, r.ReceiverName, r.RcvReceiptTotal AS Total,
--          CASE WHEN CAST(r.ReceiptNumber AS UNSIGNED) - LAG(CAST(r.ReceiptNumber AS UNSIGNED)) OVER w > 1
--               THEN 'Gap before this receipt' END AS Note
--   FROM RcvReceipts r
--   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
--   WINDOW w AS (ORDER BY CAST(r.ReceiptNumber AS UNSIGNED), r.Id)
--   ORDER BY CAST(r.ReceiptNumber AS UNSIGNED), r.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the research notes (RcvReceipts columns; Note = gap
-- marker if the procedure flags missing numbers).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS ReceiptNumber,  -- text
    NULL AS ReceiptDay,     -- 'YYYY-MM-DD'
    NULL AS ReceiverName,   -- text
    NULL AS Total,          -- DECIMAL
    NULL AS Note            -- text
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
