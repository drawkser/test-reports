-- Scanning Reconciliation Report: one row per recorded land-record receipt item, with its index status and
-- (once gap:scan-log is closed) its latest scan.
--
-- Legacy source: CDalLedger.vb GetScanningReconciliationReportItems(), which ran
--   SELECT ri.*, kyri.* FROM RcvReceipt a, RcvReceiptItem ri, <state land-record item table> kyri
--   WHERE a.ReceiptID = ri.ReceiptID AND ri.receiptitemid = kyri.receiptitemid
--     AND ri.RDate >= From AND ri.RDate <= To [AND Right(a.ReceiptNumber, len) = StationID]
--     [AND a.ReceiverName = UserName] AND ri.IsVoid = 0
--   ORDER BY kyri.docno
-- and then, per row: "Unverified" if the doc no is in IndexUnverified, else "Verified" if in Index1, else
-- "Not Indexed"; and the latest ScanLog row (ORDER BY scandate DESC, scantime DESC) for its DocNo/Book/Page.
-- Legacy's "Index Type" screen parameter is passed in but never used by the query, so it is not ported.
-- NXT: RcvReceiptItems (Book/Page NOT NULL = land-record item) LEFT JOIN LandRecords for the status.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from      "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to        "YYYY-MM-DD", last receipt day (inclusive)
--   3rd ?  station   station id (suffix of the receipt number), '' = all stations
--   4th ?  station   same value again
--   5th ?  receiver  RcvReceipts.ReceiverName, '' = all receivers
--   6th ?  receiver  same value again
--
-- TODO(params): the legacy "By Transaction ID" mode (RcvReceiptItems.Id between two ids) is not ported.
-- To run it by hand, replace the ? with e.g. '2026-11-01', '2026-11-30', '', '', '', ''.

SELECT
    ri.Id AS ReceiptItemId,
    ri.DocNo,
    ri.Book,
    ri.Page,
    -- Legacy ri.RDate / ri.RTime (when the item was recorded). TODO(verify): receipt date + item creation time.
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS RecordedDay,
    DATE_FORMAT(ri.CreatedAt, '%h:%i:%s %p') AS RecordedTime,
    ri.PageCount AS RecordedPageCount,
    lr.Status AS LandRecordStatus,          -- NULL when no land record exists yet (legacy "Not Indexed")
    -- TODO(data, gap:scan-log): legacy ScanLog.ScanDate / ScanTime / ScannedPageCount / Errors of the latest scan
    --   for this DocNo/Book/Page. NXT has no scan history; ScanLog is only written to the legacy DB with
    --   synthetic values. Partial substitute meanwhile: ri.Imagesavailable / lr.Image, lr.NumberPages.
    NULL AS ScanDay,
    NULL AS ScanTime,
    NULL AS ScannedPageCount,
    NULL AS ScanErrors
FROM RcvReceiptItems ri
JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
LEFT JOIN LandRecords lr ON lr.Id = ri.LandRecordId
WHERE
    -- Land-record items only (legacy join to the state item table). NXT "No Book" items have Book and Page NULL.
    NOT (ri.Book IS NULL AND ri.Page IS NULL)
    -- TODO(data, gap:item-void): legacy "ri.IsVoid = 0"; NXT items have no void flag.
    AND r.ReceiptDate >= ?                                          -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)                 -- to (inclusive)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station
    AND (? = '' OR r.ReceiverName = ?)                              -- receiver
ORDER BY ri.DocNo, ri.Id
