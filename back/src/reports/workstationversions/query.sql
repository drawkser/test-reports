-- Workstation Versions (legacy RPT_WORKSTATIONVERSIONS, catalog report 68). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of Get_WorkstationVersionReport here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 68 (RPT_WORKSTATIONVERSIONS) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE Get_WorkstationVersionReport;      -- name from the VB code; use the SPName from the catalog if it differs
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL Get_WorkstationVersionReport():
      (no arguments)
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   (none: the legacy screen calls the procedure with no parameters, GetDataSetFromStoredProcNoParams)
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it:
--   SELECT w.MachineName, w.StationDescription, w.VersionNumber,
--          DATE_FORMAT(w.LoginTime, '%Y-%m-%d %H:%i') AS LoginTime, DATE_FORMAT(w.LogoutTime, '%Y-%m-%d %H:%i') AS LogoutTime
--   FROM Workstations w
--   ORDER BY w.MachineName, w.Id

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the NXT Workstations table (SystemDevice).
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS MachineName,         -- text
    NULL AS StationDescription,  -- text
    NULL AS VersionNumber,       -- text
    NULL AS LoginTime,           -- text
    NULL AS LogoutTime           -- text
FROM DUAL
WHERE FALSE
