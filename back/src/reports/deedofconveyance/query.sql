-- Deed Of Conveyance Report: one row per (deed, active party). build.ts groups the rows per deed.
--
-- Legacy source: CDalLedger.vb LoadLedgerDeedOfConveyanceReportItems(), which ran (for indexunverified, then index1)
--   SELECT a.*, b.Valuation FROM <state land-record item table> b, indexunverified a, RcvReceipt r, RcvReceiptItem ri
--   WHERE b.ReceiptItemID = ri.ReceiptItemID AND ri.ReceiptID = r.ReceiptID
--     AND a.Kind = b.Kind AND a.Book = b.Book AND a.Page = b.Page AND a.Kind = 'DEED'
--     AND a.Date >= From AND a.Date <= To
--     [AND Right(a.ReceiptNumber, len) = StationID] [AND a.ReceiverName = UserName]
--   ORDER BY a.docno, a.Date, a.Grantor, a.GrantorGiven1, a.GrantorGiven2
-- (legacy index rows are one per grantor/grantee pair; CLedgerDeedConveyanceReport.HandleRekeyRecordset split
-- them into a deed list plus grantor and grantee lists.)
-- NXT: LandRecords = the deed, LandRecordParties = its parties (one row each), RcvReceiptItems.LandRecordId
-- links the receipt item that holds the Valuation entered at the counter.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from      "YYYY-MM-DD", first deed date (inclusive)
--   2nd ?  to        "YYYY-MM-DD", last deed date (inclusive)
--   3rd ?  station   station id (suffix of the receipt number), '' = all stations
--   4th ?  station   same value again
--   5th ?  receiver  RcvReceipts.ReceiverName, '' = all receivers
--   6th ?  receiver  same value again
--
-- TODO(params): the legacy "By Transaction ID" mode (r.ReceiptNumber between two receipt numbers) is not ported.
-- To run it by hand, replace the ? with e.g. '2026-10-01', '2026-10-31', '', '', '', ''.

SELECT
    lr.Id AS LandRecordId,
    lr.DocNo,
    DATE_FORMAT(lr.Date, '%Y-%m-%d') AS RecordDay,
    lr.Kind,
    lr.Book,
    lr.Page,
    lr.`Desc` AS Description,
    ri.Valuation,
    p.Id AS PartyId,                    -- NULL when the deed has no active party
    p.Type AS PartyType,                -- 'OR' grantor, 'EE' grantee
    p.Category AS PartyCategory,        -- 'F' firm / 'I' individual; printed in the legacy "Code" column
    p.Name AS PartyName,
    p.Given AS PartyGiven,
    -- TODO(data, gap:party-annotations): legacy printed three statuses per party (firm IDX_4/5, given1 IDX_6/8,
    --   given2 IDX_7/9). NXT keeps one Status per party, possibly blank for migrated records.
    p.Status AS PartyStatus
FROM LandRecords lr
JOIN RcvReceiptItems ri ON ri.LandRecordId = lr.Id
JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
LEFT JOIN LandRecordParties p
    ON p.LandRecordId = lr.Id
   AND p.IsActive = 1
   AND p.Type IN ('OR', 'EE')
WHERE
    lr.Kind = 'DEED'
    AND lr.Date >= ?                                                -- from
    AND lr.Date < DATE_ADD(?, INTERVAL 1 DAY)                       -- to (inclusive)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station
    AND (? = '' OR r.ReceiverName = ?)                              -- receiver
-- Deed order as legacy (docno, date); grantors before grantees, each in index order.
ORDER BY lr.DocNo, lr.Date, lr.Id, ri.Id, p.Type = 'EE', p.Seq IS NULL, p.Seq, p.Id
