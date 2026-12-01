-- Bulk Print Image List (legacy RPT_BULK_PRINT_IMAGES, catalog report 46). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of GetBulkPrintImageList here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 46 (RPT_BULK_PRINT_IMAGES) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE GetBulkPrintImageList;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL GetBulkPrintImageList(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- TODO(data, gap:bulk-print-log): if the procedure reads a legacy print-history table, NXT has no equivalent;
-- if it reads scanlog + receipt items (expected), the sketch below needs no new data.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS RecordDate, dt.InstrType AS BookType,
--          lr.Book, lr.Page, lr.Kind, lr.DocNo, ri.PageCount
--   FROM RcvReceiptItems ri
--   JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
--   JOIN LandRecords lr ON lr.Id = ri.LandRecordId
--   LEFT JOIN DocTypes dt ON dt.Id = lr.DocTypeId
--   WHERE r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
--     AND ri.Imagesavailable > 0
--   ORDER BY dt.BookTypeId, lr.Book, lr.Page, lr.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from gap bulk-print-log (book/page, kind, doc no, page
-- count).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS RecordDate,  -- 'YYYY-MM-DD'
    NULL AS BookType,    -- text
    NULL AS Book,        -- INT
    NULL AS Page,        -- INT
    NULL AS Kind,        -- text
    NULL AS DocNo,       -- text
    NULL AS PageCount    -- INT, totalled
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
