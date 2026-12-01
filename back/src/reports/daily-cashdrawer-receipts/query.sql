-- Daily Receipts - Cash Drawer Ledger Report: one row per receipt of the day, with its tender split.
--
-- Legacy source: CLedgerDailyReceiptsReport.vb getItems() (report type drrCashDrawer), which ran per drawer:
--   select rcvreceipt.*, count(checknumber) as checkcount,
--          case when Mid(receiptnumber, Instr(receiptnumber, '-') + 1, 3) = 'wp' then 0
--               else Mid(receiptnumber, Instr(receiptnumber, '-') + 1, 3) end as stationid
--   from rcvreceipt left join rcvreceiptchecks on rcvreceiptchecks.receiptid = rcvreceipt.receiptid
--   where receiptdate = '<From day>'            -- the screen passes the From field as both From and To
--   group by receiptnumber order by receivername, receiptnumber
-- and kept the receipts whose stationid belongs to the drawer (CCSCashDrawerStationAssignment), or, for
-- per-user drawers (procedure IsCashDrawerByUsername returns a row), whose ReceiverName is the drawer name.
-- Legacy tender columns (CheckTendered, CashTendered, ACHTendered, PayAccountTendered, EscrowAccountTendered)
-- are NXT RcvReceiptPayments rows by Discriminator; legacy "PayAccount" is NXT CardPayment.
--
-- TODO(data, gap:cash-drawers): NXT has no drawer ↔ station/user assignments, so build.ts groups by station
--   (the receipt-number suffix) instead of by configured drawer.
-- TODO(procedure): IsCashDrawerByUsername(inWSUserName) decides user- vs station-assigned drawers; export it
--   (SHOW CREATE PROCEDURE IsCashDrawerByUsername;) once gap cash-drawers adds the assignment tables.
-- TODO(params): legacy "By Transaction ID" mode (receipt-item ID range) is not ported.
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  date  "YYYY-MM-DD", the receipt day
--   2nd ?  date  same value (end of the day)

SELECT
    r.Id AS ReceiptId,
    r.ReceiptNumber,
    -- Legacy stationid: the 3 characters after the '-' of the receipt number; web-portal receipts ('wp') → 0.
    CASE WHEN SUBSTRING(r.ReceiptNumber, LOCATE('-', r.ReceiptNumber) + 1, 3) = 'wp' THEN '0'
         ELSE SUBSTRING(r.ReceiptNumber, LOCATE('-', r.ReceiptNumber) + 1, 3) END AS Station,
    r.ReceiverName,
    DATE_FORMAT(r.ReceiptDate, '%H:%i:%s') AS EntryTime,  -- TODO(verify): legacy ReceiptTime format
    r.`From` AS CustomerName,
    r.RcvReceiptTotal AS ReceiptTotal,
    r.ChangeDue,
    COUNT(CASE WHEN p.Discriminator = 'CheckPayment' THEN 1 END) AS CheckCount,
    SUM(CASE WHEN p.Discriminator = 'CheckPayment' THEN p.Amount ELSE 0 END) AS CheckAmount,
    SUM(CASE WHEN p.Discriminator = 'CashPayment' THEN p.Amount ELSE 0 END) AS CashTendered,
    SUM(CASE WHEN p.Discriminator = 'AchPayment' THEN p.Amount ELSE 0 END) AS AchAmount,
    SUM(CASE WHEN p.Discriminator = 'CardPayment' THEN p.Amount ELSE 0 END) AS PayAccountAmount,
    SUM(CASE WHEN p.Discriminator = 'EscrowPayment' THEN p.Amount ELSE 0 END) AS EscrowAmount
FROM RcvReceipts r
LEFT JOIN RcvReceiptPayments p ON p.RcvReceiptId = r.Id   -- LEFT: a receipt with no payments still prints
WHERE
    r.ReceiptDate >= ?                                    -- the day
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)       -- (whole calendar day)
GROUP BY r.Id
-- Legacy "order by receivername, receiptnumber"; build.ts then groups by station, keeping this order.
ORDER BY r.ReceiverName, r.ReceiptNumber, r.Id
