-- ACH Transfer Details By Vendor Report: one row per receipt ITEM of every receipt in the date range that
-- has an ACH payment, sorted by vendor first. Identical to ../ach-transfer-details/query.sql except for the
-- ORDER BY; read that file for the full legacy → NXT mapping of every column, join and filter.
--
-- Legacy source: CLedgerACHReport.Generate(RPT_ACH_TRANSFER_SUMMARY) sets isByVendor = True and calls
--   CDalLedger.LoadLedgerDetailReportItems(..., IsByVendor = True), which ran
--     SELECT a.ACHTendered AS aACH, a.From, a.Line1, a.ReceiptDate AS aRdate, a.ReceiptNumber, a.ReceiptID,
--            b.ReceiptItemID, b.RTime, b.IsVoid, c.Code AS aCode, ...
--     FROM rcvreceipt a, rcvreceiptitem b, doctypes c, rcvreceiptachpayments d
--     WHERE a.ReceiptID = b.ReceiptID AND b.ReceivingCode = c.RecvCode AND d.receiptid = a.receiptid
--       AND a.ReceiptDate >= 'yyyy/mm/dd' AND a.ReceiptDate <= 'yyyy/mm/dd'
--       [AND Right(a.ReceiptNumber, n) = station] [AND a.ReceiverName = user]
--       [AND a.departmentID = d] [AND a.locationID = l]
--     ORDER BY d.vendorname, a.ReceiptDate, b.IsVoid asc, a.ReceiptNumber, b.ReceiptItemID
--
-- In short (details in ../ach-transfer-details/query.sql):
--   * ACH amount = SUM(Amount) of the receipt's RcvReceiptPayments rows with Discriminator = 'AchPayment'
--     (legacy a.ACHTendered); vendor = RcvACHVendors.Name (legacy rcvreceiptachpayments.vendorname).
--   * Instr Type = ri.ReceivingCode (legacy doctypes.Code looked up by RecvCode); Time = ri.CreatedAt.
--   * "b.IsVoid asc" is dropped: NXT receipt items have no void flag (gap:item-void) and legacy only
--     re-ordered voided items, never hid them.
--   * LEFT JOIN items, no doctypes filter: no ACH receipt can fall out of the totals.
--   * Only the date-range mode is ported; see the TODO(params) in index.ts.
--   * $0.00 ACH receipts are returned so build.ts can tell "No ACH records found." from a $0.00 report.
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
-- Legacy IsByVendor order: vendor name, then day, receipt number, item id (r.Id keeps receipts that share
-- a number apart). Legacy sorted by rcvreceiptachpayments.vendorname; here by the same RcvACHVendors.Name.
ORDER BY ach.VendorName, ReceiptDay, r.ReceiptNumber, r.Id, ri.Id
