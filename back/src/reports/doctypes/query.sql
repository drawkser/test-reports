-- Document Types Listing: DRAFT placeholder until the legacy procedure is ported.
--
-- Legacy: frmBookManager.vb (Book Manager > Print), not ctlLedgerReports.vb calls the catalog procedure for report id 34
-- with the arguments below, and prints whatever it returns.
/*
TODO(procedure): paste the exported body of the catalog procedure for report id 34 here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file (and build.ts for row-by-row logic).

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"
and "report-catalog"):
  CALL GetCCSReports();      -- result set 1: the row with EnumID = 34 gives SPName, ReportName, PrintLayout;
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
--   1st ?  blnIncludeDecommissioned  '1' when "Exclude decommissioned" is unchecked in Book Manager, else '0'
--
-- TODO(data, gap:doctype-recvcode): if the procedure prints DocTypes.RecvCode, NXT has no such column.
--
-- Draft sketch from the research (data/unavailable.json plan), NOT verified against the procedure:
/*
   -- Document types with their book. Unverified (the procedure decides the columns).
   SELECT dt.Code, dt.InstrType, bt.BookName, dt.IndexCategory, dt.IsErecordable, dt.RecvDecommissioned
   FROM DocTypes dt
   JOIN BookTypes bt ON bt.Id = dt.BookTypeId
   WHERE (? = '1' OR COALESCE(dt.RecvDecommissioned, 0) = 0)   -- blnIncludeDecommissioned
   ORDER BY bt.BookName, dt.Code, dt.Id
*/
--
-- Runnable placeholder: the expected columns and no rows, so POST /reports/doctypes/debug works and the Row
-- type in query.ts is clear. (No LIMIT 0: the framework appends its own LIMIT, so WHERE FALSE is used.)
SELECT
    CAST(NULL AS CHAR(255)) AS Col1             -- TODO(procedure): replace with the procedure's real result columns
FROM (SELECT ? AS blnIncludeDecommissioned) AS legacy_args   -- the procedure's IN parameters
WHERE FALSE
