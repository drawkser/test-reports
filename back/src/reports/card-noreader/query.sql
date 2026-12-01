-- Credit Card Report (legacy RPT_CARD_NOREADER, catalog report 59). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_CardReport_NoReader here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 59 (RPT_CARD_NOREADER) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_CardReport_NoReader;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_CardReport_NoReader(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- TODO(data, gap:card-processor): "no reader" (keyed entry), processor transaction date and reference lived in
-- legacy CCSCreditCardRecords; NXT card payments have only Acct and Amount.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay, r.ReceiptNumber, r.`From` AS ReceivedFrom, p.Acct, p.Amount
--   FROM RcvReceiptPayments p
--   JOIN RcvReceipts r ON r.Id = p.RcvReceiptId
--   WHERE p.Discriminator = 'CardPayment'
--     AND r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
--     -- AND <entry mode = keyed>: needs gap card-processor
--   ORDER BY r.ReceiptDate, r.ReceiptNumber, p.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns unknown; guessed from the NXT CardPayment columns.
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS ReceiptDay,     -- 'YYYY-MM-DD'
    NULL AS ReceiptNumber,  -- text
    NULL AS ReceivedFrom,   -- text
    NULL AS Acct,           -- text
    NULL AS Amount          -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
