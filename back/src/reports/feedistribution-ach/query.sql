-- Fee Distribution ACH Payments (legacy RPT_FEEDISTRIBUTION_ACH, catalog report 66). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of the catalog SPName for report 66 here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 66 (RPT_FEEDISTRIBUTION_ACH) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE <SPName>;
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL <SPName>(FromDate, ToDate):
      FromDate  By Date: txtRptFrom as 'yyyy/mm/dd'; By Transaction ID: txtRptNumberFrom as typed
      ToDate    By Date: txtRptTo as 'yyyy/mm/dd'; By Transaction ID: txtRptNumberTo as typed
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from: a "YYYY-MM-DD" date, or a transaction id when rangeType = id
--   2nd ?  ToDate    to:   same, inclusive
--
-- TODO(procedure): how an ACH payment is split across an item's fee columns is decided by the procedure; also
-- whether returned ACH items (IsReturned) are excluded.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   -- per item paid by ACH, net of reversals/returns; then unpivot the RcvReceiptItems fee columns into (Fee, Amount)
--   SELECT ri.Id, v.Name AS Vendor, pi.Amount - COALESCE(pi.ReversedAmount, 0) AS PaidByAch,
--          ri.LandTransferFee, ri.XferStamps, ri.PensionFund, ri.AutomationFund, ri.StateGeneralFund,
--          ri.CountyReceipts, ri.FloodplainMappingFee, ri.DcrFee, ri.SpecialFee, ri.LineTotal
--   FROM RcvReceiptPaymentItems pi
--   JOIN RcvReceiptPayments p ON p.Id = pi.RcvReceiptPaymentId AND p.Discriminator = 'AchPayment'
--   LEFT JOIN RcvACHVendors v ON v.Id = p.RcvACHVendorId
--   JOIN RcvReceiptItems ri ON ri.Id = pi.RcvReceiptItemId
--   JOIN RcvReceipts r ON r.Id = p.RcvReceiptId
--   WHERE pi.IsReturned = 0
--     AND r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)   -- By Date
--     -- By Transaction ID: ri.Id BETWEEN ? AND ?  (only if legacy ids are mapped; see TODO(params))

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns unknown; guessed as one row per fee bucket (like the Fee
-- Distribution Summary).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS Fee,     -- text
    NULL AS Amount   -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
