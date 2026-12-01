-- Daily Land Transfer Collections: one row per land-record receipt item received in the date range.
--
-- Legacy source: CLedgerLandTransferCollReport.vb (Generate), which ran
--   select ReceiptNumber, DocNo, Book, Page, LandTransferFee, xferstamps as excisetax, fee
--   from rcvreceipt r join rcvreceiptitem ri ... join rcvlandrecordsreceiptitem lr ...
--   where ri.isvoid = 0 and r.ReceiptDate >= From and r.ReceiptDate <= To
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from  "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to    "YYYY-MM-DD", last receipt day (inclusive)
--
-- Do not add a LIMIT: the framework appends the 10,000-row cap.
-- To run it by hand, replace the two ? with dates, e.g. '2026-11-01' and '2026-11-30'.

SELECT
    r.ReceiptNumber,
    ri.DocNo,
    ri.Book,
    ri.Page,
    ri.LandTransferFee,
    ri.XferStamps AS ExciseTax          -- legacy xferstamps, printed as "Excise Tax"
FROM RcvReceipts r
-- Legacy rcvreceiptitem + rcvlandrecordsreceiptitem are one table in NXT: RcvReceiptItems.
JOIN RcvReceiptItems ri ON ri.RcvReceiptId = r.Id
WHERE
    -- Legacy INNER JOIN to rcvlandrecordsreceiptitem kept land-record items only.
    -- NXT marks a non land-record ("No Book") item with Book and Page both NULL.
    NOT (ri.Book IS NULL AND ri.Page IS NULL)
    -- Legacy "ri.isvoid = 0" has no equivalent: NXT receipt items have no void flag.
    -- Receipt date range as whole calendar days (no time zone conversion).
    AND r.ReceiptDate >= ?                                  -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)         -- to (inclusive: before the next day)
-- Legacy has no ORDER BY; this keeps the receipt entry order stable and reproducible.
ORDER BY r.ReceiptDate, r.ReceiptNumber, ri.Sequence, ri.Id
