-- Transfer Report: one row per (document with additional index data, active party). build.ts groups per document.
--
-- Legacy source: CDalLedger.vb LoadLedgerTransferReportItems() + getTransferItemsForTable(), which ran
-- (for indexunverified, then index1)
--   SELECT a.*, b.* FROM additionalindexdata a, indexunverified b
--   WHERE a.DocNo = left(b.DocNo, <doc no size>) AND a.DocType = b.Kind
--     AND b.Date >= From AND b.Date <= To
--     [AND Right(b.ReceiptNumber, len) = StationID] [AND c.ReceiverName = UserName]
--   GROUP BY Left(b.DocNo, 9)
--   ORDER BY b.Date, b.docno, b.Grantor, b.GrantorGiven1, b.GrantorGiven2
-- and started a new item on every new "Book:Page". The receiver filter referenced an alias "c" that was never
-- joined, so in legacy choosing a receiver made the query fail; here it filters on the document's receipt.
-- Legacy shows "Transfer report not implemented for NC" for NC counties (WV-style counties only).
-- NXT: LandRecordAdditionalIndexData (one row per LandRecord) + LandRecords + LandRecordParties.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from      "YYYY-MM-DD", first document date (inclusive)
--   2nd ?  to        "YYYY-MM-DD", last document date (inclusive)
--   3rd ?  station   station id (suffix of the receipt number), '' = all stations
--   4th ?  station   same value again
--   5th ?  receiver  RcvReceipts.ReceiverName, '' = all receivers
--   6th ?  receiver  same value again
--
-- TODO(verify): decide with the business whether the station / receiver filters are wanted at all (broken in legacy).
-- To run it by hand, replace the ? with e.g. '2026-10-01', '2026-10-31', '', '', '', ''.

SELECT
    lr.Id AS LandRecordId,
    DATE_FORMAT(lr.Date, '%Y-%m-%d') AS RecordDay,
    lr.Book,
    lr.Page,
    aid.District,
    aid.Map,
    aid.Parcel,
    aid.CharacterOfInterestConveyed,
    aid.OriginalQuantity,
    aid.PartConveyed,
    aid.ExceptionsAndReservations,
    aid.OriginalRemarks,
    p.Type AS PartyType,            -- 'OR' grantor, 'EE' grantee; NULL when the document has no active party
    p.Name AS PartyName,
    p.Given AS PartyGiven,
    -- TODO(data, gap:party-annotations): legacy appended firm / given1 / given2 statuses (IDX_4..IDX_9);
    --   NXT has one Status per party, possibly blank for migrated records.
    p.Status AS PartyStatus
FROM LandRecordAdditionalIndexData aid
JOIN LandRecords lr ON lr.Id = aid.LandRecordId
LEFT JOIN RcvReceipts r ON r.Id = lr.RcvReceiptId
LEFT JOIN LandRecordParties p
    ON p.LandRecordId = lr.Id
   AND p.IsActive = 1
   AND p.Type IN ('OR', 'EE')
WHERE
    lr.Date >= ?                                                    -- from
    AND lr.Date < DATE_ADD(?, INTERVAL 1 DAY)                       -- to (inclusive)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station
    AND (? = '' OR r.ReceiverName = ?)                              -- receiver
ORDER BY lr.Date, lr.DocNo, lr.Id, p.Type = 'EE', p.Seq IS NULL, p.Seq, p.Id
