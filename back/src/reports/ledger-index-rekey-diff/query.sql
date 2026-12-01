-- Index Rekey Differences Report: DRAFT placeholder until the legacy procedure is ported.
--
-- Legacy: ctlLedgerReports.vb `Case RPT_LEDGER_INDEX_REKEY_DIFF` calls the catalog procedure for report id 28
-- with the arguments below, and prints whatever it returns.
/*
TODO(procedure): paste the exported body of the catalog procedure for report id 28 here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file (and build.ts for row-by-row logic).

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"
and "report-catalog"):
  CALL GetCCSReports();      -- result set 1: the row with EnumID = 28 gives SPName, ReportName, PrintLayout;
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
--   3rd ?  inDocNo     always '' from this screen (= every document in the range)
--
-- TODO(data, gap:indexing-history): who keyed each pass and when is not in NXT.
--
-- Draft sketch from the research (data/unavailable.json plan), NOT verified against the procedure:
/*
   -- Documents whose rekey pass differed from the first indexing pass. Unverified.
   -- NXT keeps both passes in LandRecordParties (OriginParty, IsCreatedInIndexAndRekey, IsReconciled, IsAccepted);
   -- per-pass user/time is missing (gap indexing-history).
   SELECT lr.DocNo, lr.Code, lr.Kind, lr.Book, lr.Page, DATE_FORMAT(lr.Date, '%Y-%m-%d') AS DocDay
   FROM LandRecords lr
   WHERE lr.HadReconciliationDifferences = 1
     AND lr.Date >= ? AND lr.Date < DATE_ADD(?, INTERVAL 1 DAY)
   ORDER BY lr.Date, lr.DocNo, lr.Id
*/
--
-- Runnable placeholder: the expected columns and no rows, so POST /reports/ledger-index-rekey-diff/debug works and the Row
-- type in query.ts is clear. (No LIMIT 0: the framework appends its own LIMIT, so WHERE FALSE is used.)
SELECT
    CAST(NULL AS CHAR(50)) AS DocNo,            -- document number (expected; confirm from the procedure)
    CAST(NULL AS CHAR(255)) AS Col1             -- TODO(procedure): replace with the procedure's real result columns
FROM (SELECT ? AS FromDate, ? AS ToDate, ? AS inDocNo) AS legacy_args   -- the procedure's IN parameters
WHERE FALSE
