-- Recorded Vital Record Counts: DRAFT placeholder until the legacy procedure is ported.
--
-- Legacy: ctlLedgerReports.vb `Case RPT_VITAL_RECORD_RECORDED_COUNT` calls the catalog procedure for report id 44 (code hint: GetVitalCountReport)
-- with the arguments below, and prints whatever it returns.
/*
TODO(procedure): paste the exported body of the catalog procedure for report id 44 here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file (and build.ts for row-by-row logic).

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"
and "report-catalog"):
  CALL GetCCSReports();      -- result set 1: the row with EnumID = 44 gives SPName, ReportName, PrintLayout;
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
   -- Counts and pages per vital record type. Unverified.
   SELECT 'Birth' AS VitalType, COUNT(*) AS Records, SUM(NumberPages) AS Pages FROM Births
    WHERE IsVoid = 0 AND RecordedDate >= ? AND RecordedDate < DATE_ADD(?, INTERVAL 1 DAY)
   UNION ALL SELECT 'Death', COUNT(*), SUM(NumberPages) FROM Deaths WHERE IsVoid = 0 AND RecordedDate >= ? AND RecordedDate < DATE_ADD(?, INTERVAL 1 DAY)
   UNION ALL SELECT 'Marriage', COUNT(*), SUM(NumberPages) FROM Marriages WHERE IsVoid = 0 AND RecordedDate >= ? AND RecordedDate < DATE_ADD(?, INTERVAL 1 DAY)
   UNION ALL SELECT 'Military', COUNT(*), SUM(NumberPages) FROM Militaries WHERE IsVoid = 0 AND RecordedDate >= ? AND RecordedDate < DATE_ADD(?, INTERVAL 1 DAY)
*/
--
-- Runnable placeholder: the expected columns and no rows, so POST /reports/vital-record-recorded-count/debug works and the Row
-- type in query.ts is clear. (No LIMIT 0: the framework appends its own LIMIT, so WHERE FALSE is used.)
SELECT
    CAST(NULL AS CHAR(50)) AS VitalType,        -- expected (Birth, Death, Marriage, Military); confirm from the procedure
    CAST(NULL AS CHAR(255)) AS Col1             -- TODO(procedure): replace with the procedure's real result columns
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters
WHERE FALSE
