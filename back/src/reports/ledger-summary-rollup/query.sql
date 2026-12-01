-- Ledger Summary Report - Rollup: the ledger-summary query collapsed per doc type code over the whole range
-- (legacy populateTempLedgerSummaryTable with blnIsRollup: "Group By b.Code" instead of "Group By a.RDate, b.Code").
-- Same SELECT list as ../ledger-summary/query.sql (build.ts / pdf.ts / csv.ts are shared); ReceiptDay is NULL on item rows.
-- The legacy roll-up screen has no department / location filter.
-- Two kinds of rows (RowKind):
--   'item'    one row per doc type code: count, line total and the fee/fund sums
--   'receipt' one row per receipt in range with its tender totals (for the Cash/Check/ACH/... totals at the end)
--
-- Legacy source: CDalLedger.vb LoadSummaryLedgerReportItems() → populateTempLedgerSummaryTable(), one INSERT per
-- receipt-item table (land records per state, no book, vital records, marriages, hunt/fish, escrow credit ...):
--   select b.IndexCategory, b.BookName, a.RDate, b.Code, b.InstrType, Count(b.InstrType), Sum(c.LineTotal), <fees of c>
--   from rcvreceiptitem a, doctypes b, rcvreceipt d, <item table> c
--   where a.ReceivingCode = b.RecvCode and a.ReceiptItemID = c.ReceiptItemID and a.ReceiptID = d.ReceiptID
--     and a.IsVoid <> '1' and a.RDate between From and To [station] [receiver] [department] [location]
--   group by b.Code                     -- then: SELECT * FROM temp ORDER BY aBook, aCode
-- NC land records: fees = sum(Fee, SpecialFee, FloodplainMappingFee, XferStamps, LandTransferFee, DcrFee, PensionFund,
--   AutomationFund, StateGeneralFund, StateTreasurerAmount, CountyReceipts); NC no-book: sum(Fee, SpecialFee,
--   PensionFund, AutomationFund, CountyReceipts). build.ts picks the columns per IndexCategory.
-- The payment totals come from CLedgerSummaryReport.applyCashCheckVals → CDALReceipt.LoadReceipts (same filters).
-- NXT: the legacy item tables are one table, RcvReceiptItems; DocTypes.Code = RcvReceiptItems.ReceivingCode.
--
-- Parameters (bound in this order by query.ts; the filter block appears twice, once per part):
--   1st/7th ?  from      "YYYY-MM-DD", first receipt day (inclusive)
--   2nd/8th ?  to        "YYYY-MM-DD", last receipt day (inclusive)
--   3rd/9th ?  station   station id (suffix of the receipt number), '' = all; 4th/10th same value
--   5th/11th ?  receiver  RcvReceipts.ReceiverName, '' = all; 6th/12th same value
--
-- TODO(params): the legacy "By Transaction ID" mode (RcvReceiptItems.Id between two ids) is not ported.
-- TODO(data, gap:vital-fees): vital-record and marriage fee splits (VitalRecordsReceipts, NCCTF, DVCF, KY/WV
--   marriage columns) have no NXT columns; those sales are ordinary no-book items in NXT.
-- TODO(data, gap:state-fees): WV/KY/OH/TN land-record fee columns do not exist in NXT (NC/SC set only).
-- TODO(data, gap:hunt-fish-licenses): hunting & fishing license sales (WV/KY) do not exist in NXT.
-- To run it by hand, replace the ? with e.g. '2026-11-01', '2026-11-30' and '' for every filter (twice).

SELECT
    'item' AS RowKind,
    NULL AS ReceiptDay,                     -- no day grouping in the roll-up
    bt.BookName,
    dt.IndexCategory,                       -- LR, NB, ESCROWCREDIT, ... (decides which fee columns print)
    dt.Code,
    dt.InstrType,
    COUNT(*) AS ItemCount,
    SUM(ri.LineTotal) AS LineTotal,
    SUM(ri.RecordingPrice) AS RecordingFee, -- legacy c.Fee ("Recording"). TODO(verify): RecordingPrice vs BaseCharge
    SUM(ri.SpecialFee) AS SpecialFee,
    SUM(ri.FloodplainMappingFee) AS FloodplainMappingFee,
    SUM(ri.XferStamps) AS XferStamps,
    SUM(ri.LandTransferFee) AS LandTransferFee,
    SUM(ri.DcrFee) AS DcrFee,
    SUM(ri.PensionFund) AS PensionFund,
    SUM(ri.AutomationFund) AS AutomationFund,
    SUM(ri.StateGeneralFund) AS StateGeneralFund,
    SUM(ri.StateTreasurerAmount) AS StateTreasurerAmount,
    SUM(ri.CountyReceipts) AS CountyReceipts,
    NULL AS ReceiptTotal,
    NULL AS ChangeDue,
    NULL AS CashAmount,
    NULL AS CheckAmount,
    NULL AS AchAmount,
    NULL AS CardAmount,
    NULL AS EscrowAmount
FROM RcvReceiptItems ri
JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
-- TODO(data, gap:doctype-recvcode): legacy joined a.ReceivingCode = b.RecvCode; NXT writes ReceivingCode = Code.
JOIN DocTypes dt ON dt.Code = ri.ReceivingCode
JOIN BookTypes bt ON bt.Id = dt.BookTypeId
WHERE
    -- TODO(data, gap:item-void): legacy "a.IsVoid <> '1'"; NXT items have no void flag.
    r.ReceiptDate >= ?                                              -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)                 -- to (inclusive)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station
    AND (? = '' OR r.ReceiverName = ?)                              -- receiver
GROUP BY dt.Id, bt.Id

UNION ALL

SELECT
    'receipt' AS RowKind,
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay,
    NULL, NULL,
    r.ReceiptNumber AS Code,
    r.`From` AS InstrType,                  -- payer (legacy Randolph "DSS" ACH split looks at it)
    NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL,
    r.RcvReceiptTotal AS ReceiptTotal,
    r.ChangeDue,
    SUM(CASE WHEN p.Discriminator = 'CashPayment' THEN p.Amount ELSE 0 END) AS CashAmount,
    SUM(CASE WHEN p.Discriminator = 'CheckPayment' THEN p.Amount ELSE 0 END) AS CheckAmount,
    SUM(CASE WHEN p.Discriminator = 'AchPayment' THEN p.Amount ELSE 0 END) AS AchAmount,
    SUM(CASE WHEN p.Discriminator = 'CardPayment' THEN p.Amount ELSE 0 END) AS CardAmount,      -- legacy PayAccount
    SUM(CASE WHEN p.Discriminator = 'EscrowPayment' THEN p.Amount ELSE 0 END) AS EscrowAmount
FROM RcvReceipts r
LEFT JOIN RcvReceiptPayments p ON p.RcvReceiptId = r.Id
WHERE
    r.ReceiptDate >= ?                                              -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)                 -- to (inclusive)
    AND (? = '' OR SUBSTRING_INDEX(r.ReceiptNumber, '-', -1) = ?)   -- station
    AND (? = '' OR r.ReceiverName = ?)                              -- receiver
GROUP BY r.Id

-- Items first, in the legacy order (book, code); then the receipts.
ORDER BY RowKind, BookName, Code
