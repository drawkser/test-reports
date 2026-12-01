-- ERecording Activity Report Totals: DRAFT placeholder until the legacy procedure is ported.
--
-- Legacy: ctlLedgerReports.vb `Case RPT_ERECORDING_ACTIVITY_TOTALS` calls the catalog procedure for report id 33
-- with the arguments below, and prints whatever it returns.
/*
TODO(procedure): paste the exported body of the catalog procedure for report id 33 here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file (and build.ts for row-by-row logic).

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"
and "report-catalog"):
  CALL GetCCSReports();      -- result set 1: the row with EnumID = 33 gives SPName, ReportName, PrintLayout;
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
--   1st ?  FromDate    'yyyy-mm-dd 00:00:00' in "By Date" mode, OR the From receipt-item ID text in "By Transaction ID" mode
--   2nd ?  ToDate      'yyyy-mm-dd 00:00:00' too: MIDNIGHT AT THE START of the To day (TODO(verify): check whether the procedure adds a day)
--
-- TODO(data, gap:erecording-activity): eRecording package activity is not linked to NXT receipts yet.
--
-- Draft sketch from the research (data/unavailable.json plan), NOT verified against the procedure:
/*
   -- Counts and totals per submitter/day for eRecording receipts. Unverified.
   SELECT DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay, r.`From` AS Submitter, COUNT(*) AS Receipts, SUM(r.RcvReceiptTotal) AS Total
   FROM RcvReceipts r
   JOIN RcvReceiptOriginations o ON o.Id = r.RcvReceiptOriginationId AND o.Name = 'eRecording'
   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < ?
   GROUP BY ReceiptDay, Submitter
*/
--
-- Runnable placeholder: the expected columns and no rows, so POST /reports/erecording-activity-totals/debug works and the Row
-- type in query.ts is clear. (No LIMIT 0: the framework appends its own LIMIT, so WHERE FALSE is used.)
SELECT
    CAST(NULL AS CHAR(255)) AS Col1             -- TODO(procedure): replace with the procedure's real result columns
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters
WHERE FALSE
