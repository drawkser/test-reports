-- ACH Transfer Details Report: one row per receipt ITEM of every receipt in the date range that has an
-- ACH payment, with the receipt's ACH total, vendor, payer and the item's instrument details.
--
-- Legacy source: CLedgerACHReport.Generate(RPT_ACH_TRANSFER_DETAILS) calls
--   CDalLedger.LoadLedgerDetailReportItems(..., IsByVendor = False), which ran
--     SELECT a.ACHTendered AS aACH, a.From, a.Line1, a.ReceiptDate AS aRdate, a.ReceiptNumber, a.ReceiptID,
--            b.ReceiptItemID, b.RTime, b.IsVoid, c.Code AS aCode, ...
--     FROM rcvreceipt a, rcvreceiptitem b, doctypes c
--     WHERE a.ReceiptID = b.ReceiptID AND b.ReceivingCode = c.RecvCode
--       AND a.ReceiptDate >= 'yyyy/mm/dd' AND a.ReceiptDate <= 'yyyy/mm/dd'
--       [AND Right(a.ReceiptNumber, n) = station] [AND a.ReceiverName = user]
--       [AND a.departmentID = d] [AND a.locationID = l]
--     ORDER BY a.ReceiptDate, b.IsVoid asc, a.ReceiptNumber, b.ReceiptItemID
--   Book/Page came from loading each land-record item (CLedgerWVDetailedReportItem.LoadFromRS), and
--   manipulateData() read each receipt's vendor from rcvreceiptachpayments.
--   The by-vendor report (ach-transfer-summary) runs the same query sorted by vendor first.
--
-- Legacy → NXT mapping:
--   * a.ACHTendered (one number per receipt) → SUM(Amount) of the receipt's AchPayment rows in
--     RcvReceiptPayments (EF table-per-hierarchy, Discriminator = 'AchPayment'); NXT's own
--     RcvReceipt.ACHTendered is defined the same way. Computed per receipt in the `ach` derived table so
--     each item row carries the receipt total once (it is counted once per receipt in build.ts).
--   * rcvreceiptachpayments.vendorname → RcvACHVendors.Name via AchPayment.RcvACHVendorId. NXT allows several
--     ACH payments per receipt (all with one vendor today); differing names are listed together (" / ").
--   * c.Code ("Instr Type") → ri.ReceivingCode. Legacy looked the code up in doctypes by RecvCode only to
--     print doctypes.Code; NXT DocTypes has no RecvCode and receipt items store that code directly
--     (every ACH item's ReceivingCode matches a DocTypes.Code). Joining DocTypes is avoided on purpose:
--     its Code is not unique ('UCC' appears twice) and would duplicate item rows.
--   * b.RTime ("hh:mm AMPM" string) → ri.CreatedAt, formatted in build.ts. CreatedAt is written on the same
--     clock as ReceiptDate (no time zone conversion, like every receipt date in these reports); for items
--     migrated from legacy it may be the migration time rather than the legacy RTime.
--   * Book/Page → ri.Book / ri.Page (NULL for items that are not land records; printed blank).
--   * "b.IsVoid asc" only moved voided items after the others inside a day; the legacy report never hid
--     them. NXT receipt items have no void flag (gap:item-void), so every item sorts as not voided.
--   * LEFT JOIN items (legacy: inner join): an ACH receipt without items still prints one line, so its ACH
--     money is not missing from the totals. Legacy also dropped items whose code was not in doctypes;
--     nothing is dropped here, for the same reason.
--   * Only the date-range mode is ported (no receipt-number range, station, receiver, department or
--     location filter); see the TODO(params) in index.ts.
--
-- Receipts whose ACH total is 0 are returned on purpose: legacy printed "No ACH records found." only when
-- no receipt in the range had an ACH payment row at all. build.ts skips $0.00 receipts (legacy
-- `If CDbl(.ACH) > 0`).
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from  "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to    "YYYY-MM-DD", last receipt day (inclusive)
--
-- Do not add a LIMIT: the framework appends the 10,000-row cap.
-- To run it by hand, replace the two ? with dates, e.g. '2026-11-01' and '2026-11-30'.

SELECT
    r.Id AS ReceiptId,
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay,       -- calendar day used for the daily totals
    r.ReceiptNumber,
    ach.VendorName,                                             -- legacy dctVendors(ReceiptID)
    ach.AchAmount,                                              -- legacy a.ACHTendered (receipt level)
    r.`From` AS Payer,
    r.Line1,
    ri.Id AS ItemId,                                            -- NULL when the receipt has no items
    ri.ReceivingCode AS InstrType,                              -- legacy c.Code
    ri.Book,
    ri.Page,
    DATE_FORMAT(ri.CreatedAt, '%Y-%m-%d %H:%i:%s') AS ItemCreatedAt  -- legacy b.RTime
FROM RcvReceipts r
-- One row per receipt that has an ACH payment: its ACH total and vendor name(s).
-- (Aggregates every AchPayment row; the outer WHERE keeps only the receipts in the date range.)
JOIN (
    SELECT
        p.RcvReceiptId,
        SUM(p.Amount) AS AchAmount,
        GROUP_CONCAT(DISTINCT v.Name ORDER BY v.Name SEPARATOR ' / ') AS VendorName
    FROM RcvReceiptPayments p
    -- LEFT JOIN: a payment whose vendor row is missing still counts (legacy printed a blank vendor).
    LEFT JOIN RcvACHVendors v ON v.Id = p.RcvACHVendorId
    WHERE p.Discriminator = 'AchPayment'                        -- ACH tender only (not cash, check, card, escrow)
    GROUP BY p.RcvReceiptId
) ach ON ach.RcvReceiptId = r.Id
-- Legacy rcvreceiptitem (+ its land-record details) is one NXT table: RcvReceiptItems.
LEFT JOIN RcvReceiptItems ri ON ri.RcvReceiptId = r.Id
WHERE
    -- Receipt date range as whole calendar days (no time zone conversion).
    r.ReceiptDate >= ?                                          -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)             -- to (inclusive: before the next day)
-- Legacy order: day, receipt number, item id (r.Id keeps receipts that share a number apart).
ORDER BY ReceiptDay, r.ReceiptNumber, r.Id, ri.Id
