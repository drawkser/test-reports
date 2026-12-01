-- Nelson Transfer Tax (legacy RPT_NELSONXFER, catalog report 70). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_XferTaxReport here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 70 (RPT_NELSONXFER) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_XferTaxReport;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_XferTaxReport(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- NXT RcvReceiptItems.Valuation is an INT; the sketch casts it so it formats as money.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay, r.ReceiptNumber, ri.DocNo, ri.Book, ri.Page,
--          CAST(ri.Valuation AS DECIMAL(18,2)) AS Valuation, ri.XferStamps, ri.LandTransferFee
--   FROM RcvReceiptItems ri
--   JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
--   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
--     AND (ri.XferStamps <> 0 OR ri.LandTransferFee <> 0)
--   ORDER BY r.ReceiptDate, r.ReceiptNumber, ri.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the research notes (RcvReceiptItems transfer-tax
-- columns).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS ReceiptDay,       -- 'YYYY-MM-DD'
    NULL AS ReceiptNumber,    -- text
    NULL AS DocNo,            -- text
    NULL AS Book,             -- INT
    NULL AS Page,             -- INT
    NULL AS Valuation,        -- DECIMAL
    NULL AS XferStamps,       -- DECIMAL
    NULL AS LandTransferFee   -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
