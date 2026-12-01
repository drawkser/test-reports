-- Copies Automation Fund (legacy RPT_AUTOMATION_COPIES, catalog report 49). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of GetCopiesAutomationData here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 49 (RPT_AUTOMATION_COPIES) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE GetCopiesAutomationData;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL GetCopiesAutomationData(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- TODO(procedure): the list of copy receiving codes and the automation share
-- (RcvFeeFactorsNoBooks.AutomationFundFactor or RcvReceiptItems.AutomationFund) come from the procedure.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay, r.ReceiptNumber, ri.ReceivingCode,
--          ri.PageCount, ri.LineTotal, ri.AutomationFund
--   FROM RcvReceiptItems ri
--   JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
--   LEFT JOIN RcvFeeFactorsNoBooks f ON f.RecvCode = ri.ReceivingCode
--   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
--     AND ri.Book IS NULL AND ri.Page IS NULL                -- no-book items (legacy rcvreceiptnobook)
--     AND ri.ReceivingCode IN (/* copy codes from the procedure */)
--   ORDER BY r.ReceiptDate, r.ReceiptNumber, ri.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the research notes (no-book RcvReceiptItems fee
-- columns).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS ReceiptDay,      -- 'YYYY-MM-DD'
    NULL AS ReceiptNumber,   -- text
    NULL AS ReceivingCode,   -- text
    NULL AS PageCount,       -- INT, totalled
    NULL AS LineTotal,       -- DECIMAL
    NULL AS AutomationFund   -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
