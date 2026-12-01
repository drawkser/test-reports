-- Nelson Doc Storage (legacy RPT_NELSONDOCSTORAGE, catalog report 69). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_DocStorageFeeReport here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 69 (RPT_NELSONDOCSTORAGE) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_DocStorageFeeReport;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_DocStorageFeeReport(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- TODO(data): NXT RcvReceiptItems has no document-storage fee column; find the legacy column the procedure
-- sums and map it (possibly SpecialFee) or add one.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay, r.ReceiptNumber, ri.DocNo, ri.DocType,
--          ri.SpecialFee AS DocStorageFee                       -- assumption, see the note above
--   FROM RcvReceiptItems ri
--   JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
--   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
--     AND ri.SpecialFee <> 0
--   ORDER BY r.ReceiptDate, r.ReceiptNumber, ri.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns unknown; guessed as one row per receipt item with its storage fee.
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS ReceiptDay,     -- 'YYYY-MM-DD'
    NULL AS ReceiptNumber,  -- text
    NULL AS DocNo,          -- text
    NULL AS DocType,        -- text
    NULL AS DocStorageFee   -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
