-- Receipt Audit Report - Department (legacy RPT_LEDGER_RECEIPT_AUDIT_DEPT, catalog report 53). DRAFT: placeholder query.
/*
TODO(procedure): paste the exported body of the catalog SPName for report 53 here, then rewrite it against NXT tables
(as a plain SELECT in this file; never as a stored procedure in the NXT DB).

  How to get it, on the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; gaps legacy-procedures, report-catalog):
    CALL GetCCSReports();
      result set 1: the row with EnumID = 53 (RPT_LEDGER_RECEIPT_AUDIT_DEPT) gives SPName, ReportName and PrintLayout
      result set 2: that report's column specs (label, order, width %, alignment, group/subtotal) → pdf.ts COLUMNS
    SHOW CREATE PROCEDURE <SPName>;
  or every routine at once:
    mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql

  The legacy screen calls it as CALL <SPName>(FromDate, ToDate, inDeptId, inLocId):
      FromDate  txtRptFrom as 'yyyy/mm/dd'
      ToDate    txtRptTo as 'yyyy/mm/dd'
      inDeptId  cboDepartment.SelectedIndex (a dropdown index, not an id)
      inLocId   cboLocation.SelectedIndex (a dropdown index, not an id)
  Legacy dates were 'yyyy/mm/dd' strings; NXT compares DATETIME columns, so query.ts binds "YYYY-MM-DD" instead.
*/
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  FromDate  from, "YYYY-MM-DD" (first day, inclusive)
--   2nd ?  ToDate    to,   "YYYY-MM-DD" (last day, inclusive)
--   3rd ?  inDeptId  department
--   4th ?  inLocId   location
--
-- TODO(data): NXT RcvReceipts.DepartmentId/LocationId exist, but NXT has no Departments/Locations tables, so
-- names (and the legacy dropdown order) are unavailable.
-- Legacy RcvAudit history was not migrated (gap receipt-audit-fields): NXT audits start at go-live.
--
-- Draft sketch from the research (NXT tables named in data/unavailable.json). Check it against the procedure
-- body before using it. From gap receipt-audit-fields (NXT is MySQL 8, so JSON_TABLE works).:
--   SELECT DATE_FORMAT(a.CreatedAt, '%Y-%m-%d %H:%i') AS ChangeDate, r.ReceiptNumber, j.RcvReceiptItemId AS ReceiptItemId,
--          a.Station, a.UserName, j.Entity AS TableChanged, j.Field AS FieldChanged,
--          j.BeforeValue AS OriginalValue, j.AfterValue AS NewValue, a.Reason
--   FROM RcvReceiptAudits a
--   JOIN RcvReceipts r ON r.Id = a.RcvReceiptId,
--        JSON_TABLE(a.ItemChangesJson, '$[*]' COLUMNS (
--          RcvReceiptItemId INT PATH '$.RcvReceiptItemId', Entity VARCHAR(100) PATH '$.Entity', Field VARCHAR(100) PATH '$.Field',
--          BeforeValue TEXT PATH '$.BeforeValue', AfterValue TEXT PATH '$.AfterValue')) j
--   WHERE a.CreatedAt >= ? AND a.CreatedAt < DATE_ADD(?, INTERVAL 1 DAY)
--     AND r.DepartmentId = ? AND r.LocationId = ?
--   -- UNION ALL the same for HeaderChangesJson, AddressChangesJson and PaymentChangesJson
--   ORDER BY ReceiptNumber, ChangeDate

-- PLACEHOLDER (runnable, returns no rows) so the debug endpoint works and query.ts has an explicit Row type.
-- TODO(procedure): output columns guessed from the legacy RcvAudit columns (CDALReceipt.vb); only
-- ReceiptNumber is confirmed by the VB post-processing call.
-- WHERE FALSE instead of LIMIT 0: the framework appends its own LIMIT (the row cap).
SELECT
    NULL AS ChangeDate,     -- text
    NULL AS ReceiptNumber,  -- text
    NULL AS ReceiptItemId,  -- INT
    NULL AS Station,        -- text
    NULL AS UserName,       -- text
    NULL AS TableChanged,   -- text
    NULL AS FieldChanged,   -- text
    NULL AS OriginalValue,  -- text
    NULL AS NewValue,       -- text
    NULL AS Reason          -- text
FROM (SELECT ? AS FromDate, ? AS ToDate, ? AS inDeptId, ? AS inLocId) AS legacy_args   -- the procedure's IN parameters, in order
WHERE FALSE
