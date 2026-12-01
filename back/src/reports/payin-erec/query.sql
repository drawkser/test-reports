-- Pay In Erecording (legacy RPT_PAYIN_EREC, catalog report 56). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_OHPayInReport here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 56 (RPT_PAYIN_EREC) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_OHPayInReport;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_OHPayInReport(FromDate, ToDate, inType):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
      inType    'ERECORDING' (constant for this report)
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--   3rd ?  inType    'ERECORDING' (IN_TYPE in query.ts)
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay, r.ReceiptNumber, v.Name AS ReceivedFrom,
--          p.Discriminator AS PaymentType, p.Amount
--   FROM RcvReceipts r
--   JOIN RcvReceiptOriginations o ON o.Id = r.RcvReceiptOriginationId AND o.Name = 'eRecording'
--   JOIN RcvReceiptPayments p ON p.RcvReceiptId = r.Id
--   LEFT JOIN RcvACHVendors v ON v.Id = p.RcvACHVendorId      -- AchPayment rows carry the vendor
--   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
--   ORDER BY r.ReceiptDate, r.ReceiptNumber, p.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns unknown; nothing in the VB source names them; these are
-- placeholders for a receipt/payment listing.
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS ReceiptDay,     -- 'YYYY-MM-DD'
    NULL AS ReceiptNumber,  -- text
    NULL AS ReceivedFrom,   -- text
    NULL AS PaymentType,    -- text
    NULL AS Amount          -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate, ? AS inType) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
