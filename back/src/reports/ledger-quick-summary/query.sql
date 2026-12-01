-- Ledger Quick Summary Report: one row per receipt day + receipt code (doc type), with the count, line
-- total and up to four fee columns for that code's book category.
--
-- Legacy source: CDalLedger.LoadQuickSummaryLedgerReportItems (NC branch). It fills a scratch table with one
-- INSERT ... SELECT per receipt-item table, all shaped like:
--   select b.IndexCategory, b.BookName, a.RDate, b.Code, b.InstrType, Count(b.InstrType), Sum(c.LineTotal), <fees>
--   from rcvreceiptitem a, doctypes b, rcvreceipt d, <item table> c
--   where a.ReceivingCode = b.RecvCode and a.ReceiptItemID = c.ReceiptItemID and a.ReceiptID = d.ReceiptID
--     and a.IsVoid <> '1' and a.RDate >= 'yyyy/mm/dd' and a.RDate <= 'yyyy/mm/dd'
--   group by a.RDate, b.Code                                          (rollup: group by b.Code)
-- then reads it back ordered by aBook, aRDate, aCode. NC fee columns per item table:
--   land records (LR)  Fee1 sum(XferStamps)  Fee2 sum(LandTransferFee)  Fee3 sum(StateTreasurerAmount)
--                      Fee4 sum(CountyReceipts + AutomationFund + PensionFund)
--   no-book (NB)       Fee1 sum(CountyReceipts + AutomationFund + PensionFund)
--   escrow credit      Fee1 sum(LineTotal)
--   vital records      Fee1 sum(VitalRecordsReceipts)  Fee2 county share      ← not in NXT
--   NC marriage        Fee1 sum(NCCTF)  Fee2 sum(DVCF)  Fee3 county share      ← not in NXT
-- NXT flattens every item table into RcvReceiptItems, so the category comes from the item's doc type.
--
-- TODO(data, gap:vital-fees): VITALRECORDS rows (VitalRecordsReceipts) are omitted: no NXT fee column.
-- TODO(data, gap:nc-marriage-items): MARRNC rows (NCCTF, DVCF) are omitted: no NXT fee columns.
-- TODO(data, gap:item-void): legacy skips voided items (a.IsVoid <> '1'); NXT items have no void flag.
-- TODO(data, gap:doctype-recvcode): legacy joins on DocTypes.RecvCode; NXT has only Code. One doc type per
--   code is taken (lowest Id) so a duplicated Code can't double-count items.
-- TODO(procedure): counties with feature UseNewQuickSummaryRollupFormat run the stored procedure
--   GetLedgerQuickSummaryRollupReport(FromDate, ToDate as 'yyyy-MM-dd') instead of this SQL; export it
--   (SHOW CREATE PROCEDURE GetLedgerQuickSummaryRollupReport;) if Gaston has that flag on.
-- TODO(verify): legacy groups by the item date a.RDate; NXT uses the receipt date.
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  from  "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to    "YYYY-MM-DD", last receipt day (inclusive)

SELECT
    dt.IndexCategory,                                   -- LR, NB or ESCROWCREDIT: picks the fee columns
    bt.BookName AS Book,                                -- the "category" heading of the printed group
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS RDay,
    dt.Code,
    dt.InstrType AS Name,
    COUNT(*) AS ItemCount,
    SUM(ri.LineTotal) AS LineTotal,
    -- COALESCE: legacy item tables stored 0, NXT's flattened columns can be NULL for other item kinds.
    CASE dt.IndexCategory
        WHEN 'LR' THEN SUM(COALESCE(ri.XferStamps, 0))
        WHEN 'NB' THEN SUM(COALESCE(ri.CountyReceipts, 0) + COALESCE(ri.AutomationFund, 0) + COALESCE(ri.PensionFund, 0))
        ELSE SUM(ri.LineTotal)                          -- ESCROWCREDIT
    END AS Fee1,
    CASE WHEN dt.IndexCategory = 'LR' THEN SUM(COALESCE(ri.LandTransferFee, 0)) END AS Fee2,
    CASE WHEN dt.IndexCategory = 'LR' THEN SUM(COALESCE(ri.StateTreasurerAmount, 0)) END AS Fee3,
    CASE WHEN dt.IndexCategory = 'LR'
        THEN SUM(COALESCE(ri.CountyReceipts, 0) + COALESCE(ri.AutomationFund, 0) + COALESCE(ri.PensionFund, 0))
    END AS Fee4
FROM RcvReceiptItems ri
JOIN RcvReceipts r ON r.Id = ri.RcvReceiptId
JOIN DocTypes dt ON dt.Id = (SELECT MIN(d2.Id) FROM DocTypes d2 WHERE d2.Code = ri.ReceivingCode)
JOIN BookTypes bt ON bt.Id = dt.BookTypeId
WHERE
    dt.IndexCategory IN ('LR', 'NB', 'ESCROWCREDIT')    -- the NC item kinds NXT has fees for
    AND r.ReceiptDate >= ?                              -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)     -- to (inclusive: before the next day)
GROUP BY dt.IndexCategory, bt.BookName, RDay, dt.Code, dt.InstrType
-- Legacy reads the scratch table "order by aBook, aRDate, aCode"; IndexCategory keeps it unique.
ORDER BY Book, RDay, dt.Code, dt.IndexCategory
