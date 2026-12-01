-- Ledger Detail Report: one row per receipt item, with its receipt's header and tender totals repeated on
-- every item row (build.ts prints the receipt header once, on its first item).
--
-- Legacy source: CDalLedger.vb LoadLedgerDetailReportItems(), which ran
--   SELECT a.CashTendered, a.CheckTendered, a.ACHTendered, a.PayAccountTendered, a.EscrowAccountTendered,
--          a.ChangeDue, a.Refund, c.Code, a.From, b.IsVoid, a.Line1, a.Line2, ... (receipt + item + doc type)
--   FROM rcvreceipt a, rcvreceiptitem b, doctypes c
--   WHERE a.ReceiptID = b.ReceiptID AND b.ReceivingCode = c.RecvCode
--     AND <receipt date range | b.ReceiptItemID range> [station] [receiver] [department] [location]
--   ORDER BY a.ReceiptDate, b.IsVoid, a.ReceiptNumber, b.ReceiptItemID
-- and CLedgerWVDetailedReportItem.LoadFromRS loaded each item's fee columns from its state/category item table;
-- CDALReceipt.GetReceiptChecks / GetReceiptPayAccountPayments listed each check and card payment.
-- NXT: tenders are RcvReceiptPayments rows by Discriminator (PayAccount = CardPayment); the legacy item tables
-- are one table, RcvReceiptItems.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from        "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to          "YYYY-MM-DD", last receipt day (inclusive)
--   3rd ?  station     station id (suffix of the receipt number), '' = all; 4th ? same value
--   5th ?  receiver    RcvReceipts.ReceiverName, '' = all; 6th ? same value
--   7th ?  department  RcvReceipts.DepartmentId, '' = all; 8th ? same value
--   9th ?  location    RcvReceipts.LocationId, '' = all; 10th ? same value
--
-- TODO(params): the legacy "By Transaction ID" mode (RcvReceiptItems.Id between two ids) is not ported.
-- TODO(data, gap:vital-fees): vital-record / marriage / wills / certificate / candidate-filing fee splits have no
--   NXT columns (those sales are no-book items in NXT); their fee text prints blank.
-- TODO(data, gap:state-fees): WV/KY/OH/TN/SC land-record fee columns do not exist in NXT (NC set only).
-- TODO(data, gap:hunt-fish-licenses): hunting & fishing license and stamp items do not exist in NXT.
-- To run it by hand, replace the ? with e.g. '2026-11-01', '2026-11-30' and '' for the other eight.

SELECT
    r.Id AS ReceiptId,
    r.ReceiptNumber,
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay,
    r.ReceiverName,
    r.`From` AS Payer,
    r.Line1,
    r.Line2,
    r.RcvReceiptTotal AS ReceiptTotal,
    r.ChangeDue,
    pay.CashAmount,
    pay.CheckAmount,
    pay.AchAmount,
    pay.CardAmount,                                 -- legacy PayAccountTendered
    pay.EscrowAmount,
    pay.Checks,                                     -- JSON [{amount, number}] (legacy GetReceiptChecks)
    pay.Cards,                                      -- JSON [{amount, number}] (legacy GetReceiptPayAccountPayments)
    -- TODO(data, gap:refunds): legacy rcvreceipt.Refund (Orange prints a Refund column); NXT has no refund amount.
    NULL AS Refund,
    ri.Id AS ReceiptItemId,
    dt.IndexCategory,                               -- LR, NB, ESCROWCREDIT, ... (decides the fee text)
    dt.Code,
    ri.Book,
    ri.Page,
    ri.DocNo,
    -- Legacy item RTime. TODO(verify): format (12-hour with AM/PM assumed) and that CreatedAt is the entry time.
    DATE_FORMAT(ri.CreatedAt, '%h:%i:%s %p') AS ItemTime,
    ri.LineTotal,
    ri.RecordingPrice AS RecordingFee,              -- legacy Fee ("Record:"). TODO(verify): RecordingPrice vs BaseCharge
    ri.SpecialFee,
    ri.FloodplainMappingFee,
    ri.XferStamps,
    ri.LandTransferFee,
    ri.DcrFee,
    ri.PensionFund,
    ri.AutomationFund,
    ri.StateGeneralFund,
    ri.StateTreasurerAmount,
    ri.CountyReceipts,
    -- TODO(data, gap:item-void): legacy b.IsVoid drove the per-day VOIDED ITEMS section. NXT items cannot be voided,
    --   so every item is live (migrated voided items, if any were copied, print as live).
    0 AS IsVoid
FROM RcvReceipts r
JOIN RcvReceiptItems ri ON ri.RcvReceiptId = r.Id
-- TODO(data, gap:doctype-recvcode): legacy joined b.ReceivingCode = c.RecvCode; NXT writes ReceivingCode = Code.
JOIN DocTypes dt ON dt.Code = ri.ReceivingCode
-- Tender totals and the check / card lists of the receipt (legacy one column per tender type on rcvreceipt).
LEFT JOIN LATERAL (
    SELECT
        SUM(CASE WHEN p.Discriminator = 'CashPayment' THEN p.Amount ELSE 0 END) AS CashAmount,
        SUM(CASE WHEN p.Discriminator = 'CheckPayment' THEN p.Amount ELSE 0 END) AS CheckAmount,
        SUM(CASE WHEN p.Discriminator = 'AchPayment' THEN p.Amount ELSE 0 END) AS AchAmount,
        SUM(CASE WHEN p.Discriminator = 'CardPayment' THEN p.Amount ELSE 0 END) AS CardAmount,
        SUM(CASE WHEN p.Discriminator = 'EscrowPayment' THEN p.Amount ELSE 0 END) AS EscrowAmount,
        JSON_ARRAYAGG(CASE WHEN p.Discriminator = 'CheckPayment'
            THEN JSON_OBJECT('amount', CAST(p.Amount AS CHAR), 'number', p.CheckNumber) END) AS Checks,
        JSON_ARRAYAGG(CASE WHEN p.Discriminator = 'CardPayment'
            THEN JSON_OBJECT('amount', CAST(p.Amount AS CHAR), 'number', p.Acct) END) AS Cards
    FROM RcvReceiptPayments p
    WHERE p.RcvReceiptId = r.Id
) pay ON TRUE
WHERE
    r.ReceiptDate >= ?                                              -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)                 -- to (inclusive)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station
    AND (? = '' OR r.ReceiverName = ?)                              -- receiver
    AND (? = '' OR r.DepartmentId = ?)                              -- department
    AND (? = '' OR r.LocationId = ?)                                -- location
-- Legacy order: day, live before voided, receipt, item.
ORDER BY ReceiptDay, IsVoid, r.ReceiptNumber, r.Id, ri.Id
