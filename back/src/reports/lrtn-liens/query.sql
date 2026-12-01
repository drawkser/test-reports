-- TN Liens Report (legacy RPT_LRTN_LIENS, catalog report 63). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_LRTNReport here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 63 (RPT_LRTN_LIENS) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_LRTNReport;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_LRTNReport(FromDate, ToDate, inType):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
      inType    'LIENS' (constant for this report)
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--   3rd ?  inType    'LIENS' (IN_TYPE in query.ts)
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it. Parties may come from LandRecordParties (Type = grantor/grantee) instead of the denormalized LandRecords.Grantor/Grantee; follow the procedure.:
--   SELECT DATE_FORMAT(lr.Date, '%Y-%m-%d') AS RecordDate, lr.DocNo, lr.Book, lr.Page, lr.Kind,
--          lr.Grantor, lr.Grantee, lr.Money AS Amount
--   FROM LandRecords lr
--   JOIN DocTypes dt ON dt.Id = lr.DocTypeId
--   WHERE lr.Date >= ? AND lr.Date < DATE_ADD(?, INTERVAL 1 DAY)
--     AND dt.Code IN (/* the LIENS doc type codes from the procedure */)
--     -- referenced (released/assigned) instruments, if printed, come from LandRecordRefs
--   ORDER BY lr.Date, lr.Book, lr.Page, lr.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the research notes (LandRecords columns); the
-- procedure decides the real projection.
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS RecordDate,  -- 'YYYY-MM-DD'
    NULL AS DocNo,       -- text
    NULL AS Book,        -- INT
    NULL AS Page,        -- INT
    NULL AS Kind,        -- text
    NULL AS Grantor,     -- text
    NULL AS Grantee,     -- text
    NULL AS Amount       -- DECIMAL
FROM (SELECT ? AS FromDate, ? AS ToDate, ? AS inType) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
