-- Credit Card Activity: DRAFT placeholder until Get_CreditCardReport is ported. One row per card transaction.
--
-- Legacy: CLedgerCreditCardReport.vb Generate() calls the procedure Get_CreditCardReport by name with the
-- arguments below, then manipulateData() adds daily and report totals (ported in build.ts).
/*
TODO(procedure): paste the exported body of Get_CreditCardReport here, then rewrite it against NXT tables.
Do not create procedures in NXT; port the logic into this file.

Export it from the county's legacy MySQL DB (read-only user with SHOW_ROUTINE; see data/gaps.json "legacy-procedures"):
  SHOW CREATE PROCEDURE Get_CreditCardReport;
  -- or every routine at once:
  -- mysqldump --routines --no-data --no-create-info --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines.sql

Legacy source table: CCSCreditCardRecords (card processor log, linked to receipts by ReceiptId / CCS_Guid in CDALReceipt).

<procedure body here>
*/
--
-- Parameters (bound in this order by query.ts → bindParams), exactly as the legacy screen passed them:
--   1st ?  FromDate        'yyyy/mm/dd', first day
--   2nd ?  ToDate          'yyyy/mm/dd', last day
--   3rd ?  InStationID     the workstation's station id when "This Station" is picked, else '0' (all stations)
--   4th ?  InReceiverName  receiver user name from the Receiver box, '' = ALL RECEIVERS
--
-- TODO(data, gap:card-processor): NXT card payments (RcvReceiptPayments, Discriminator = 'CardPayment') only have
--   Acct, Amount and CreatedAt: no processor ProcessDate, Transaction Date or Bank Transfer Reference.
--
-- Draft sketch from the research, NOT verified against the procedure:
/*
   SELECT r.ReceiptNumber, o.Name AS Origin,
          DATE_FORMAT(p.CreatedAt, '%Y-%m-%d') AS ProcessDate,                 -- stand-in until gap card-processor
          DATE_FORMAT(p.CreatedAt, '%Y-%m-%d %H:%i:%s') AS `Transaction Date`,  -- stand-in
          NULL AS `Bank Transfer Reference`,
          p.Amount
   FROM RcvReceiptPayments p
   JOIN RcvReceipts r ON r.Id = p.RcvReceiptId
   LEFT JOIN RcvReceiptOriginations o ON o.Id = r.RcvReceiptOriginationId
   WHERE p.Discriminator = 'CardPayment'
     AND r.ReceiptDate >= ? AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)
   ORDER BY ProcessDate, r.ReceiptNumber, p.Id
*/
--
-- Runnable placeholder: the procedure's columns (as CLedgerCreditCardReport reads them) and no rows, so
-- POST /reports/credit-card-activity/debug works. (No LIMIT 0: the framework appends its own LIMIT.)
SELECT
    CAST(NULL AS CHAR(50)) AS ReceiptNumber,
    CAST(NULL AS CHAR(100)) AS Origin,                     -- receipt origination name, printed in the "From" column
    CAST(NULL AS CHAR(10)) AS ProcessDate,                 -- processor day ('YYYY-MM-DD'): one daily total per value
    CAST(NULL AS CHAR(19)) AS `Transaction Date`,          -- 'YYYY-MM-DD HH:MM:SS'
    CAST(NULL AS CHAR(100)) AS `Bank Transfer Reference`,
    CAST(NULL AS DECIMAL(18, 4)) AS Amount
FROM (SELECT ? AS FromDate, ? AS ToDate, ? AS InStationID, ? AS InReceiverName) AS legacy_args
WHERE FALSE
