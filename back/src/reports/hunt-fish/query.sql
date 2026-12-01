-- Hunting And Fishing Report: one row per license code and per stamp code sold in the date range.
--
-- Legacy source: CDALHuntFish.vb LoadSummaryHFReportData(), which ran two queries over
--   rcvreceipt a, rcvreceiptitem b, <lines> c WHERE a.ReceiptID = b.ReceiptID AND b.ReceiptItemID = c.ReceiptItemID
--   AND b.IsVoid <> '1' AND <receipt date range> [AND station] [AND a.ReceiverName = UserName]:
--     Licenses: SELECT LicenseName, LicenseCode, Sum(Price) AS LicenseFees, Count(LicenseCode) AS LicenseCount
--               FROM ... rcvhfreceiptitemlicense c ... GROUP BY LicenseCode
--     Stamps:   SELECT StampName, Code, Sum(Price) AS StampFees, Count(StampName) AS StampCount
--               FROM ... rcvhfreceiptitemstamp c ... AND c.ApplicationType <> 2 GROUP BY Code
--
-- TODO(data, gap:hunt-fish-licenses): NXT has no license / stamp sale lines. Ask the business first whether any
--   NXT county still sells hunting & fishing licenses at the counter (WV/KY only); if not, retire the report.
--   Once NXT stores them, replace the placeholder SELECT with (same columns):
--     SELECT 'License' AS LineKind, c.LicenseCode AS Code, MAX(c.LicenseName) AS Name, SUM(c.Price) AS Fees, COUNT(*) AS SaleCount
--     FROM RcvReceipts r JOIN RcvReceiptItems ri ON ri.RcvReceiptId = r.Id JOIN <license lines> c ON c.RcvReceiptItemId = ri.Id
--     WHERE <filters below> GROUP BY c.LicenseCode
--     UNION ALL
--     SELECT 'Stamp', c.Code, MAX(c.StampName), SUM(c.Price), COUNT(*) FROM ... <stamp lines> c ...
--     WHERE <filters below> AND c.ApplicationType <> 2 GROUP BY c.Code
--     ORDER BY LineKind, Code
--   (the filters then appear twice: bind the params twice in query.ts).
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from      "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to        "YYYY-MM-DD", last receipt day (inclusive)
--   3rd ?  station   station id (suffix of the receipt number), '' = all stations
--   4th ?  station   same value again
--   5th ?  receiver  RcvReceipts.ReceiverName, '' = all receivers
--   6th ?  receiver  same value again
--
-- TODO(params): the legacy "By Transaction ID" mode is not ported.
-- To run it by hand, replace the ? with e.g. '2026-11-01', '2026-11-30', '', '', '', ''.

SELECT
    CAST(NULL AS CHAR) AS LineKind,         -- 'License' or 'Stamp'
    CAST(NULL AS CHAR) AS Code,             -- legacy LicenseCode / Code (stamp codes may carry a "~suffix")
    CAST(NULL AS CHAR) AS Name,             -- legacy LicenseName / StampName
    CAST(NULL AS DECIMAL(18, 4)) AS Fees,   -- legacy Sum(Price)
    0 AS SaleCount                          -- legacy Count(...)
FROM RcvReceipts r
WHERE
    FALSE                                                           -- placeholder: no license data in NXT yet
    AND r.ReceiptDate >= ?                                          -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)                 -- to (inclusive)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station
    AND (? = '' OR r.ReceiverName = ?)                              -- receiver
