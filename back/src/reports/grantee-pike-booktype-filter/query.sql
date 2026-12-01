-- Grantee Report - Pike, KY: the Grantee Report query plus a book-type filter (one row per land-record receipt item).
-- Same SELECT list as ../grantee/query.sql (build.ts / pdf.ts / csv.ts are shared); only the book-type filter differs.
-- Legacy: RPT_GRANTEE_PIKE_BOOKTYPE_FILTER is registered but never dispatched by the legacy menu (dead code).
--
-- Legacy source: CDalLedger.vb LoadLedgerGranteeReportItems(), which ran
--   SELECT kyri.*, dt.InstrType, dt.BookName, ri.rdate, a.CashTendered, a.CheckTendered, ...,
--          v.Code, v.Grantee, v.GranteeGiven1, v.GranteeGiven2, v.Grantor   (Index1, or IndexUnverified as uv.*)
--   FROM rcvlandrecordskyreceiptitem kyri, RcvReceiptItem ri, RcvReceipt a, DocTypes dt, BookTypes bt
--   LEFT JOIN Index1 v ON (doc no without "-suffix" = kyri.DocNo AND v.Kind = kyri.Kind)
--   LEFT JOIN IndexUnverified uv ON (same)
--   WHERE [bt.BookName IN (<book types>) AND] bt.BookName = dt.BookName AND kyri.receiptitemid = ri.receiptitemid
--     AND ri.IsVoid = '0' AND kyri.Kind = dt.Code AND ri.receivingcode = dt.recvcode AND dt.BookName != 'NO BOOK'
--     AND a.ReceiptID = ri.ReceiptID AND ri.RDate BETWEEN From AND To [station] [receiver]
--   ORDER BY ri.RDate, bt.SortIndex, bt.BookName, kyri.Book, kyri.Page
-- and kept only the first row of each Book/Page/Kind (done in build.ts).
-- The KY fee columns (ClerkFee, Postage, StateFee, HousingFund, ArchiveFee) are the report's main columns.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from      "YYYY-MM-DD", first recording day (inclusive)
--   2nd ?  to        "YYYY-MM-DD", last recording day (inclusive)
--   3rd ?  station   station id (suffix of the receipt number), '' = all stations
--   4th ?  station   same value again
--   5th ?  receiver  RcvReceipts.ReceiverName, '' = all receivers
--   6th ?  receiver  same value again
--   7th ?  bookTypes comma-separated BookTypes.BookName list, e.g. 'DEED,MORTGAGE' (legacy bt.BookName IN (...)), '' = all
--   8th ?  bookTypes same value again
--
-- TODO(params): the legacy "By Transaction ID" mode (receipt numbers between two values) is not ported.
-- To run it by hand, replace the ? with e.g. '2026-11-01', '2026-11-30', '', '', '', '', 'DEED', 'DEED'.

SELECT
    ri.Id AS ReceiptItemId,
    -- Legacy ri.RDate (item recording date). TODO(verify): NXT items have no recording date; the receipt date is used.
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS RecordedDay,
    bt.BookName,
    dt.InstrType,
    dt.Code AS Kind,                             -- legacy kyri.Kind (de-duplication key)
    ri.Book,
    ri.Page,
    ri.PageCount,
    ri.XferStamps AS Tax,                        -- legacy XFerStamps, printed as "DOC TAX"
    -- TODO(data, gap:state-fees): KY fee split per item (legacy rcvlandrecordskyreceiptitem). NXT items only carry
    --   the NC/SC fee columns, so these print blank until the KY columns exist.
    NULL AS ClerkFee,
    NULL AS Postage,
    NULL AS StateFee,
    NULL AS HousingFund,
    NULL AS ArchiveFee,
    -- Legacy PD: "P" when the receipt was paid with cash or check (CashTendered > 0 Or CheckTendered > 0), else "O".
    EXISTS (SELECT 1 FROM RcvReceiptPayments p
            WHERE p.RcvReceiptId = r.Id AND p.Discriminator IN ('CashPayment', 'CheckPayment') AND p.Amount > 0) AS PaidCashOrCheck,
    -- First grantee / grantor of the indexed document (legacy: the first Index1/IndexUnverified row).
    -- TODO(verify): "first" = lowest Seq among active parties; check against legacy prints.
    gee.Name AS GranteeName,
    gee.Given AS GranteeGiven,
    gee.Category AS GranteeCategory,             -- 'I' individual → print ", given" (legacy Right(Code, 1) = "I")
    gor.Name AS GrantorName
FROM RcvReceiptItems ri
JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
-- Legacy kyri.Kind = dt.Code AND ri.receivingcode = dt.recvcode: NXT writes ReceivingCode = DocTypes.Code.
-- TODO(data, gap:doctype-recvcode): migrated items whose ReceivingCode differs from DocTypes.Code drop out here.
JOIN DocTypes dt ON dt.Code = ri.ReceivingCode
JOIN BookTypes bt ON bt.Id = dt.BookTypeId
LEFT JOIN LandRecordParties gee ON gee.Id = (
    SELECT p.Id FROM LandRecordParties p
    WHERE p.LandRecordId = ri.LandRecordId AND p.Type = 'EE' AND p.IsActive = 1
    ORDER BY p.Seq IS NULL, p.Seq, p.Id LIMIT 1)
LEFT JOIN LandRecordParties gor ON gor.Id = (
    SELECT p.Id FROM LandRecordParties p
    WHERE p.LandRecordId = ri.LandRecordId AND p.Type = 'OR' AND p.IsActive = 1
    ORDER BY p.Seq IS NULL, p.Seq, p.Id LIMIT 1)
WHERE
    NOT (ri.Book IS NULL AND ri.Page IS NULL)                       -- land-record items only
    AND bt.BookName <> 'NO BOOK'
    -- TODO(data, gap:item-void): legacy "ri.IsVoid = '0'"; NXT items have no void flag.
    AND r.ReceiptDate >= ?                                          -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)                 -- to (inclusive)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station
    AND (? = '' OR r.ReceiverName = ?)                              -- receiver
    AND (? = '' OR FIND_IN_SET(bt.BookName, ?) > 0)                -- book types
ORDER BY RecordedDay, bt.SortIndex, bt.BookName, ri.Book, ri.Page, ri.Id
