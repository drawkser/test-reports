-- Refund Report: DRAFT placeholder until GetLedgerRefundReport is ported. One row per refunded receipt.
--
-- Legacy: CLedgerRefundReport.vb Generate() calls the procedure GetLedgerRefundReport by name with only
-- FromDate/ToDate (the screen's receipt range, station and receiver are NOT passed), then manipulateData()
-- formats the rows for ADRRefundReport (ported in build.ts).
/*
TODO(procedure): paste the exported body of GetLedgerRefundReport here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file.

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"):
  SHOW CREATE PROCEDURE GetLedgerRefundReport;
  -- or every routine at once:
  -- mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines.sql

Legacy source tables: rcvreceipt.Refund and rcvrefundaddresses (ReceiptID, Addr1-4), written by CDALReceipt.

<procedure body here>
*/
--
-- Parameters (bound in this order by query.ts → bindParams), exactly as the legacy screen passed them:
--   1st ?  FromDate  'yyyy/mm/dd' (VB6.Format(FromDate, "yyyy/mm/dd")), first day
--   2nd ?  ToDate    'yyyy/mm/dd', last day
--
-- TODO(data, gap:refunds): NXT has no refund data: RcvReceipt.Refund is a NotMapped constant 0 and there are no
--   refund name/address columns. Once the gap is closed the query is RcvReceipts + the new refund table
--   + the receipt's payment types (RcvReceiptPayments.Discriminator).
--
-- Runnable placeholder: the procedure's columns (as CLedgerRefundReport reads them) and no rows, so
-- POST /reports/refund-report/debug works. (No LIMIT 0: the framework appends its own LIMIT.)
SELECT
    CAST(NULL AS CHAR(50)) AS ReceiptNumber,
    CAST(NULL AS CHAR(255)) AS RefundName,          -- "Send To"
    CAST(NULL AS CHAR(255)) AS refundAddress,       -- rcvrefundaddresses Addr1-4, as one string
    CAST(NULL AS DECIMAL(18, 4)) AS Refund,
    CAST(NULL AS CHAR(50)) AS paymenttype,
    CAST(NULL AS DECIMAL(18, 4)) AS ReceiptTotal
FROM (SELECT ? AS FromDate, ? AS ToDate) AS legacy_args
WHERE FALSE
