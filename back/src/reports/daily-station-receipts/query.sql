-- Daily Receipts - Station Ledger Report: one row per receipt, with its tender split by payment type.
--
-- Legacy source: CLedgerDailyReceiptsReport.vb getItems() (station mode, date range), which ran:
--   select rcvreceipt.*, count(checknumber) as checkcount,
--          case when Mid(receiptnumber,Instr(receiptnumber,'-')+1,3)='wp' then 0
--               else Mid(receiptnumber,Instr(receiptnumber,'-')+1,3) end as stationid
--   from rcvreceipt left join rcvreceiptchecks on rcvreceiptchecks.receiptid = rcvreceipt.receiptid
--   where receiptdate between From and To [and departmentID = ..] [and locationID = ..]
--   group by receiptnumber
--   order by cast(Mid(receiptnumber,Instr(receiptnumber,'-')+1,3) as unsigned), receiptnumber
-- and then kept only receipts whose stationid = the "My Station" id (when one was chosen).
-- Legacy rcvreceipt had one tendered column per payment type (CheckTendered, CashTendered, ACHTendered,
-- PayAccountTendered, EscrowAccountTendered). NXT keeps one RcvReceiptPayments row per payment, typed by
-- Discriminator; PayAccount (card) is CardPayment in NXT.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from        "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to          "YYYY-MM-DD", last receipt day (inclusive)
--   3rd ?  station     station id (suffix of the receipt number), '' = all stations
--   4th ?  station     same value again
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
    -- Legacy rcvreceipt.ReceiptTime. TODO(verify): legacy time format (12h with AM/PM assumed).
    DATE_FORMAT(r.ReceiptDate, '%h:%i:%s %p') AS ReceiptTime,
    -- Legacy stationid: the text after '-' in the receipt number. NXT numbers are 'yyyyMMddHHmmss-{CcsId}'.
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
    -- TODO(data, gap:refunds): legacy rcvreceipt.Refund feeds the cash column when checks exceed the
    --   receipt total. NXT has no refund amount (overpayment is ChangeDue), so it is always NULL (= 0).
    NULL AS Refund
FROM RcvReceipts r
-- LEFT JOIN: a receipt with no payments still prints (all amounts $0.00).
LEFT JOIN RcvReceiptPayments p ON p.RcvReceiptId = r.Id
WHERE
    r.ReceiptDate >= ?                                      -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)         -- to (inclusive: before the next day)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station ("My Station")
    AND (? = '' OR r.DepartmentId = ?)                      -- department
    AND (? = '' OR r.LocationId = ?)                        -- location
GROUP BY r.Id
-- Legacy order: numeric station, then receipt number ('wp' web receipts cast to 0).
ORDER BY CAST(SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) AS UNSIGNED), r.ReceiptNumber, r.Id
