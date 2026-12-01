-- Distribution By Pay Type Report: DRAFT placeholder until the legacy procedure is ported.
--
-- Legacy: ctlLedgerReports.vb `Case RPT_DISTRUBUTION_BY_PAY_TYPE` calls the catalog procedure for report id 43 (code hint: Get_DistributionbyPayTypeReport (Harnett: Get_DistributionbyPayTypeReportNew))
-- with the arguments below, and prints whatever it returns.
/*
TODO(procedure): paste the exported body of the catalog procedure for report id 43 here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file (and build.ts for row-by-row logic).

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"
and "report-catalog"):
  CALL GetCCSReports();      -- result set 1: the row with EnumID = 43 gives SPName, ReportName, PrintLayout;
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
--   1st ?  FromDate    'yyyy/mm/dd' (VB6.Format(txtRptFrom, "yyyy/mm/dd")), first day
--   2nd ?  ToDate      'yyyy/mm/dd' (VB6.Format(txtRptTo, "yyyy/mm/dd")), last day
--
-- Draft sketch from the research (data/unavailable.json plan), NOT verified against the procedure:
/*
   -- Each fee bucket split by payment type through RcvReceiptPaymentItems (what each payment paid). Unverified;
   -- the procedure may prorate fees by PaymentItem.Amount / item LineTotal.
   SELECT p.Discriminator AS PayType, SUM(pi.Amount - pi.ReversedAmount) AS Paid,
          SUM(ri.XferStamps) AS ExciseTax, SUM(ri.LandTransferFee) AS LandTransferFee, SUM(ri.CountyReceipts) AS CountyReceipts
   FROM RcvReceiptPaymentItems pi
   JOIN RcvReceiptPayments p ON p.Id = pi.RcvReceiptPaymentId
   JOIN RcvReceiptItems ri ON ri.Id = pi.RcvReceiptItemId
   JOIN RcvReceipts r ON r.Id = p.RcvReceiptId
   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
   GROUP BY p.Discriminator
*/
--
-- Runnable placeholder: the expected columns and no rows, so POST /reports/distrubution-by-pay-type/debug works and the Row
-- type in query.ts is clear. (No LIMIT 0: the framework appends its own LIMIT, so WHERE FALSE is used.)
SELECT
    CAST(NULL AS CHAR(255)) AS Col1             -- TODO(procedure): replace with the procedure's real result columns
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters
WHERE FALSE
