-- Additional Index Amount (legacy RPT_INDEX_AMOUNT, catalog report 47). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of GetAdditionalIndexAmountData here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 47 (RPT_INDEX_AMOUNT) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE GetAdditionalIndexAmountData;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL GetAdditionalIndexAmountData(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- NXT LandRecordAdditionalIndexData.Amount/Consideration are VARCHAR: CAST them to DECIMAL (and decide what to
-- do with non-numeric text).
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT DATE_FORMAT(lr.Date, '%Y-%m-%d') AS RecordDate, lr.DocNo, lr.Kind, lr.Book, lr.Page,
--          CAST(NULLIF(ad.Amount, '') AS DECIMAL(18,2)) AS Amount,
--          CAST(NULLIF(ad.Consideration, '') AS DECIMAL(18,2)) AS Consideration,
--          lr.Money AS RecordedAmount
--   FROM LandRecordAdditionalIndexData ad
--   JOIN LandRecords lr ON lr.Id = ad.LandRecordId
--   WHERE lr.Date >= ? AND lr.Date < DATE_ADD(?, INTERVAL 1 DAY)
--     AND ad.Amount IS NOT NULL AND ad.Amount <> ''
--   ORDER BY lr.Date, lr.Book, lr.Page, lr.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the research notes (LandRecordAdditionalIndexData +
-- LandRecords).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS RecordDate,      -- 'YYYY-MM-DD'
    NULL AS DocNo,           -- text
    NULL AS Kind,            -- text
    NULL AS Book,            -- INT
    NULL AS Page,            -- INT
    NULL AS Amount,          -- DECIMAL
    NULL AS Consideration,   -- DECIMAL
    NULL AS RecordedAmount   -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
