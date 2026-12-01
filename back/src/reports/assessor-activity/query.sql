-- Assessor Activity (legacy RPT_ASSESSOR_ACTIVITY, catalog report 51). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of GetAssessorActivity here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 51 (RPT_ASSESSOR_ACTIVITY) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE GetAssessorActivity;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL GetAssessorActivity(FromDate, ToDate):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--
-- TODO(procedure): which doc types count as assessor activity (deeds/transfers only?) is decided by the
-- procedure.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it. Parties may come from LandRecordParties (Type = grantor/grantee) instead of the denormalized LandRecords.Grantor/Grantee; follow the procedure.:
--   SELECT DATE_FORMAT(lr.Date, '%Y-%m-%d') AS RecordDate, lr.DocNo, lr.Book, lr.Page, lr.Kind,
--          lr.Grantor, lr.Grantee, ad.Parcel, ad.Map, ad.District,
--          CAST(NULLIF(ad.Consideration, '') AS DECIMAL(18,2)) AS Consideration, ri.XferStamps
--   FROM LandRecords lr
--   LEFT JOIN LandRecordAdditionalIndexData ad ON ad.LandRecordId = lr.Id
--   LEFT JOIN RcvReceiptItems ri ON ri.LandRecordId = lr.Id
--   WHERE lr.Date >= ? AND lr.Date < DATE_ADD(?, INTERVAL 1 DAY)
--     AND lr.DocTypeId IN (/* assessor doc types from the procedure */)
--   ORDER BY lr.Date, lr.Book, lr.Page, lr.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the research notes (LandRecords + additional index
-- parcel/map + transfer tax).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS RecordDate,     -- 'YYYY-MM-DD'
    NULL AS DocNo,          -- text
    NULL AS Book,           -- INT
    NULL AS Page,           -- INT
    NULL AS Kind,           -- text
    NULL AS Grantor,        -- text
    NULL AS Grantee,        -- text
    NULL AS Parcel,         -- text
    NULL AS Map,            -- text
    NULL AS District,       -- text
    NULL AS Consideration,  -- DECIMAL
    NULL AS XferStamps      -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
