-- Daily Receipts - Personnel Ledger Report: one row per receipt, with its tender split by payment type.
-- Same columns as daily-station-receipts/query.sql (build.ts is shared); only the filters and order differ.
--
-- Legacy source: CLedgerDailyReceiptsReport.vb getItems() (personnel mode), which ran the station query
--   (select rcvreceipt.*, count(checknumber) as checkcount, ... from rcvreceipt left join rcvreceiptchecks ...)
--   with "and receivername = <UserName>" when a receiver was chosen, ordered by receivername, receiptnumber.
-- TODO(verify): with a receiver chosen, legacy date mode used only the From date (receiptdate = From).
--   This query uses the whole range in both cases; confirm with the business that this is wanted.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from        "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to          "YYYY-MM-DD", last receipt day (inclusive)
--   3rd ?  receiver    RcvReceipts.ReceiverName, '' = all receivers
--   4th ?  receiver    same value again
--   5th ?  department  RcvReceipts.DepartmentId, '' = all departments
--   6th ?  department  same value again
--   7th ?  location    RcvReceipts.LocationId, '' = all locations
--   8th ?  location    same value again
--
-- TODO(params): the legacy "By Transaction ID" mode (receipts having items with
--   RcvReceiptItems.Id between two ids) is not ported.
-- To run it by hand, replace the ? with e.g. '2026-11-01', '2026-11-30', '', '', '', '', '', ''.

SELECT
    r.Id AS ReceiptId,
    r.ReceiptNumber,
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay,
    DATE_FORMAT(r.ReceiptDate, '%h:%i:%s %p') AS ReceiptTime,     -- TODO(verify): legacy ReceiptTime format
    SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) AS StationId,
    r.ReceiverName,
    r.`From` AS Customer,
    r.RcvReceiptTotal AS ReceiptTotal,
    r.ChangeDue,
    COUNT(CASE WHEN p.Discriminator = 'CheckPayment' THEN 1 END) AS CheckCount,
    SUM(CASE WHEN p.Discriminator = 'CheckPayment' THEN p.Amount ELSE 0 END) AS CheckAmount,
    SUM(CASE WHEN p.Discriminator = 'CashPayment' THEN p.Amount ELSE 0 END) AS CashAmount,
    SUM(CASE WHEN p.Discriminator = 'AchPayment' THEN p.Amount ELSE 0 END) AS AchAmount,
    SUM(CASE WHEN p.Discriminator = 'CardPayment' THEN p.Amount ELSE 0 END) AS CardAmount,
    SUM(CASE WHEN p.Discriminator = 'EscrowPayment' THEN p.Amount ELSE 0 END) AS EscrowAmount,
    NULL AS Refund      -- TODO(data, gap:refunds): legacy rcvreceipt.Refund; no NXT column (= 0)
FROM RcvReceipts r
LEFT JOIN RcvReceiptPayments p ON p.RcvReceiptId = r.Id
WHERE
    r.ReceiptDate >= ?                                      -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)         -- to (inclusive: before the next day)
    AND (? = '' OR r.ReceiverName = ?)                      -- receiver
    AND (? = '' OR r.DepartmentId = ?)                      -- department
    AND (? = '' OR r.LocationId = ?)                        -- location
GROUP BY r.Id
ORDER BY r.ReceiverName, r.ReceiptNumber, r.Id
