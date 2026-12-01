-- Ledger - Fee Distribution: DRAFT placeholder until the catalog procedure for report id 16 is ported.
-- One row per printed line: a fee label and its amount.
--
-- Legacy: ctlLedgerReports.vb `Case RPT_LEDGER_FEE_DISTRIBUTION` calls the catalog procedure for report
-- id 16 (CCSCurrentReport.SPName) and hands the table to CCSExecuteReport, which prints it with the
-- ADRLedgerFeeDistribution layout (two bound fields: Labels and Values). With no rows it only shows
-- "No data can be found for the selected date range." and prints nothing.
/*
TODO(procedure): paste the exported body of the catalog procedure for report id 16 here, then rewrite it
against NXT tables. Do not create procedures in NXT; port the logic into this file.

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json
"legacy-procedures" and "report-catalog"):
  CALL GetCCSReports();      -- result set 1: the row with EnumID = 16 gives SPName, ReportName, PrintLayout
  SHOW CREATE PROCEDURE <SPName>;
  -- or every routine at once:
  -- mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines.sql

Table map: rcvreceipt → RcvReceipts; rcvreceiptitem + rcvlandrecordsreceiptitem + rcvnobookreceiptitem → RcvReceiptItems.
Legacy dates are 'yyyy/mm/dd' strings; NXT uses DATETIME (compare >= from AND < to + 1 day).

<procedure body here>
*/
--
-- Parameters (bound in this order by query.ts → bindParams), exactly as the legacy screen passed them:
--   1st ?  FromDate  'yyyy/mm/dd' in "By Date" mode, OR the From receipt-item ID text in "By Transaction ID" mode
--   2nd ?  ToDate    same, for the To field
--
-- Draft sketch from the research (each label = a SUM over RcvReceiptItems fee columns), NOT verified:
/*
   SELECT 'Excise Tax' AS Labels, SUM(ri.XferStamps) AS `Values` FROM RcvReceiptItems ri
     JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
    WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
   UNION ALL SELECT 'Land Transfer Fee', SUM(ri.LandTransferFee) ...
   UNION ALL SELECT 'State Treasurer', SUM(ri.StateTreasurerAmount) ...
   UNION ALL SELECT 'County Receipts', SUM(ri.CountyReceipts) ...      -- + AutomationFund, PensionFund, DcrFee, ...
   -- payment-type lines from RcvReceiptPayments grouped by Discriminator
*/
-- TODO(data, gap:vital-fees): if the procedure has vital-record or marriage fee buckets, NXT has no columns for them.
--
-- Runnable placeholder: the two columns the layout binds, no rows. (No LIMIT 0: the framework appends its own LIMIT.)
SELECT
    CAST(NULL AS CHAR(255)) AS Labels,                  -- fee bucket / line caption
    CAST(NULL AS CHAR(50)) AS `Values`                  -- TODO(procedure): amount (DECIMAL?) or text already formatted by the procedure
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args
WHERE FALSE
