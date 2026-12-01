-- Daily ACH Report: one row per receipt in the date range that was paid (at least partly) by ACH,
-- with its total ACH amount and the eRecording vendor(s) that sent it.
--
-- Legacy source: CLedgerACHReport.Generate(RPT_RECEIPT_ACH) calls
--   CDalLedger.LoadLedgerDetailReportItems(..., IsByVendor = False), which ran
--     SELECT a.ACHTendered AS aACH, a.ReceiptDate AS aRdate, a.ReceiptNumber, a.ReceiptID, ...
--     FROM rcvreceipt a, rcvreceiptitem b, doctypes c
--     WHERE a.ReceiptID = b.ReceiptID AND b.ReceivingCode = c.RecvCode
--       AND a.ReceiptDate >= 'yyyy/mm/dd' AND a.ReceiptDate <= 'yyyy/mm/dd'
--       [AND Right(a.ReceiptNumber, n) = station] [AND a.ReceiverName = user]
--       [AND a.departmentID = d] [AND a.locationID = l]
--     ORDER BY a.ReceiptDate, b.IsVoid asc, a.ReceiptNumber, b.ReceiptItemID
--   and then manipulateData() read the vendor of each receipt with
--     select * from rcvreceiptachpayments where receiptid in (<receipt ids>)
--
-- What changed in NXT, and why:
--   * Legacy rcvreceipt.ACHTendered (one number per receipt) is not stored in NXT: the ACH tender is the
--     AchPayment rows of RcvReceiptPayments (EF table-per-hierarchy, Discriminator = 'AchPayment'), each
--     with its own Amount and RcvACHVendorId. RcvReceipt.ACHTendered in the NXT API is exactly
--     SUM(Amount) of those rows, so that is what AchAmount is here.
--   * Legacy rcvreceiptachpayments.vendorname (one row per receipt; a second row would have crashed the
--     legacy dictionary) → RcvACHVendors.Name through AchPayment.RcvACHVendorId. NXT allows several ACH
--     payments per receipt; they all carry one vendor today, but if they ever differ the names are listed
--     together (" / ") so the receipt is still printed once and its money counted once.
--   * Legacy returned one row per receipt ITEM (it joined rcvreceiptitem only to get there) and the VB
--     loop printed, and added to every total, the whole receipt's ACH amount once per item. This query
--     returns one row per RECEIPT instead (see build.ts for the decision).
--   * The legacy join to rcvreceiptitem/doctypes also hid receipts without items; here every receipt
--     with an ACH payment is listed, so no ACH money can fall out of the totals.
--   * "b.IsVoid asc" only re-ordered voided items inside a day (the legacy report never filtered them).
--     NXT receipt items have no void flag (gap:item-void) and this query has no item rows, so it is dropped.
--   * Only the date-range mode is ported (no receipt-number range, station, receiver, department or
--     location filter); see the TODO(params) in index.ts.
--
-- Receipts whose ACH total is 0 are returned on purpose: the legacy report printed "No ACH records found."
-- only when no receipt in the range had an ACH payment row at all; with only $0.00 ACH receipts it printed
-- an empty report with a $0.00 Report Total. build.ts skips the $0.00 lines (legacy `If CDbl(.ACH) > 0`).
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
    GROUP_CONCAT(DISTINCT v.Name ORDER BY v.Name SEPARATOR ' / ') AS VendorName,  -- legacy dctVendors(ReceiptID)
    SUM(p.Amount) AS AchAmount                                  -- legacy a.ACHTendered
FROM RcvReceipts r
-- Only receipts with at least one ACH payment (the legacy report looked up every receipt's vendor in
-- rcvreceiptachpayments; receipts without one never had an ACH amount to print).
JOIN RcvReceiptPayments p
    ON p.RcvReceiptId = r.Id
   AND p.Discriminator = 'AchPayment'                           -- ACH tender only (not cash, check, card, escrow)
-- LEFT JOIN: a payment whose vendor row is missing still counts (legacy printed a blank vendor then).
LEFT JOIN RcvACHVendors v
    ON v.Id = p.RcvACHVendorId
WHERE
    -- Receipt date range as whole calendar days (no time zone conversion).
    r.ReceiptDate >= ?                                          -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)             -- to (inclusive: before the next day)
GROUP BY r.Id, ReceiptDay, r.ReceiptNumber
-- Legacy order without the item columns: day, then receipt number (r.Id makes it unique).
ORDER BY ReceiptDay, r.ReceiptNumber, r.Id
