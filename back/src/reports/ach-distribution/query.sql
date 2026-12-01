-- ACH Distribution: DRAFT placeholder until the legacy procedure is ported.
--
-- Legacy: ctlLedgerReports.vb `Case RPT_ACH_DISTRIBUTION` calls the catalog procedure for report id 32
-- with the arguments below, and prints whatever it returns.
/*
TODO(procedure): paste the exported body of the catalog procedure for report id 32 here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file (and build.ts for row-by-row logic).

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"
and "report-catalog"):
  CALL GetCCSReports();      -- result set 1: the row with EnumID = 32 gives SPName, ReportName, PrintLayout;
                             -- result set 2: its column specs (label, order, width %, alignment, grouping/subtotals)
  SHOW CREATE PROCEDURE <SPName>;
  -- or every routine at once:
  -- mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines.sql

Table map: rcvreceipt → RcvReceipts; rcvreceiptitem + rcvlandrecordsreceiptitem + rcvnobookreceiptitem → RcvReceiptItems
(no-book items: DocTypes → BookTypes.IndexCategory = 'NB'); rcvreceiptchecks → RcvReceiptPayments (Discriminator = 'CheckPayment').
Legacy dates are 'yyyy/mm/dd' strings; NXT uses DATETIME (compare >= from AND < to + 1 day).

<procedure body here>
*/
--
-- Parameters (bound in this order by query.ts → bindParams), exactly as the legacy screen passed them:
--   1st ?  FromDate    'yyyy/mm/dd' (VB6.Format(txtRptFrom, "yyyy/mm/dd")) in "By Date" mode, OR the From receipt-item ID text in "By Transaction ID" mode
--   2nd ?  ToDate      same, for the To field
--
-- TODO(data, gap:item-void): if the procedure filters ri.IsVoid = 0, NXT items have no void flag.
--
-- Draft sketch from the research (data/unavailable.json plan), NOT verified against the procedure:
/*
   -- ACH payments by vendor and the fees they paid for. Unverified.
   SELECT v.Name AS Vendor, SUM(pi.Amount - pi.ReversedAmount) AS Paid,
          SUM(ri.XferStamps) AS ExciseTax, SUM(ri.LandTransferFee) AS LandTransferFee, SUM(ri.CountyReceipts) AS CountyReceipts
   FROM RcvReceiptPayments p
   JOIN RcvACHVendors v ON v.Id = p.RcvACHVendorId
   JOIN RcvReceiptPaymentItems pi ON pi.RcvReceiptPaymentId = p.Id AND pi.IsReturned = 0
   JOIN RcvReceiptItems ri ON ri.Id = pi.RcvReceiptItemId
   JOIN RcvReceipts r ON r.Id = p.RcvReceiptId
   WHERE p.Discriminator = 'AchPayment'
     AND r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
   GROUP BY v.Id
   ORDER BY v.Name
*/
--
-- Runnable placeholder: the expected columns and no rows, so POST /reports/ach-distribution/debug works and the Row
-- type in query.ts is clear. (No LIMIT 0: the framework appends its own LIMIT, so WHERE FALSE is used.)
SELECT
    CAST(NULL AS CHAR(255)) AS Col1             -- TODO(procedure): replace with the procedure's real result columns
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters
WHERE FALSE
