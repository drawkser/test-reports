-- Deposit Report: DRAFT placeholder until the legacy procedure is ported.
--
-- Legacy: ctlLedgerReports.vb `Case RPT_DEPOSIT_REPORT` calls the catalog procedure for report id 23
-- with the arguments below, and prints whatever it returns.
/*
TODO(procedure): paste the exported body of the catalog procedure for report id 23 here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file (and build.ts for row-by-row logic).

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"
and "report-catalog"):
  CALL GetCCSReports();      -- result set 1: the row with EnumID = 23 gives SPName, ReportName, PrintLayout;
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
--   3rd ?  inReceiver  receiver user name picked in the Receiver box; '' = ALL RECEIVERS
--
-- TODO(data, gap:refunds): if the procedure nets out legacy rcvreceipt.Refund, NXT has no refund data yet.
--
-- Draft sketch from the research (data/unavailable.json plan), NOT verified against the procedure:
/*
   -- One row per receipt with its tender split (legacy bank-deposit view). Unverified until the procedure is read.
   SELECT r.ReceiptNumber, DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay, r.ReceiverName,
          SUM(CASE WHEN p.Discriminator = 'CashPayment'   THEN p.Amount ELSE 0 END) - r.ChangeDue AS Cash,
          SUM(CASE WHEN p.Discriminator = 'CheckPayment'  THEN p.Amount ELSE 0 END) AS Checks,
          SUM(CASE WHEN p.Discriminator = 'AchPayment'    THEN p.Amount ELSE 0 END) AS Ach,
          SUM(CASE WHEN p.Discriminator = 'CardPayment'   THEN p.Amount ELSE 0 END) AS Card,
          SUM(CASE WHEN p.Discriminator = 'EscrowPayment' THEN p.Amount ELSE 0 END) AS Escrow
   FROM RcvReceipts r
   LEFT JOIN RcvReceiptPayments p ON p.RcvReceiptId = r.Id
   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
     AND (? = '' OR r.ReceiverName = ?)              -- inReceiver ('' = all)
   GROUP BY r.Id
   ORDER BY r.ReceiptDate, r.ReceiptNumber, r.Id
*/
--
-- Runnable placeholder: the expected columns and no rows, so POST /reports/deposit-report/debug works and the Row
-- type in query.ts is clear. (No LIMIT 0: the framework appends its own LIMIT, so WHERE FALSE is used.)
SELECT
    CAST(NULL AS CHAR(255)) AS Col1             -- TODO(procedure): replace with the procedure's real result columns
FROM (SELECT ? AS FromDate, ? AS ToDate, ? AS inReceiver) AS legacy_args   -- the procedure's IN parameters
WHERE FALSE
