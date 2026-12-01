-- Daily Check Report: every receipt in the date range, with one row per check paid on it.
--
-- Legacy source: CLedgerChecksReport.vb calls odal.LoadReceipts(FromDate, ToDate, ...) and walks each
-- receipt's .Checks collection. Legacy rcvreceipt → NXT RcvReceipts; legacy rcvreceiptchecks →
-- NXT RcvReceiptPayments rows of the CheckPayment subtype (same CheckNumber and Amount).
-- Only the "By Date" mode is ported: no receipt-number range, station, receiver, department or
-- location filters. The legacy date path has no void predicate, so none is applied here.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from  "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to    "YYYY-MM-DD", last receipt day (inclusive)
--
-- Do not add a LIMIT: the framework appends the 10,000-row cap.
-- To run it by hand, replace the two ? with dates, e.g. '2026-11-01' and '2026-11-30'.

SELECT
    r.Id AS ReceiptId,
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay,   -- calendar day used for the daily totals
    r.ReceiptNumber,
    r.`From` AS Payer,
    r.Line1,
    r.Line2,
    p.Id AS PaymentId,                                      -- NULL when the receipt has no checks
    p.CheckNumber,
    p.Amount
FROM RcvReceipts r
-- LEFT JOIN: a receipt without checks still counts as a matching receipt (it decides whether the
-- legacy report prints "No records found." or a $0.00 Report Total), even though it prints no line.
LEFT JOIN RcvReceiptPayments p
    ON p.RcvReceiptId = r.Id
   AND p.Discriminator = 'CheckPayment'                     -- checks only (not cash, card, ...)
WHERE
    -- Receipt date range as whole calendar days (no time zone conversion).
    r.ReceiptDate >= ?                                      -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)         -- to (inclusive: before the next day)
-- Day, then receipt, then check: the order the legacy collection is printed in.
ORDER BY ReceiptDay, r.ReceiptNumber, r.Id, p.Id
