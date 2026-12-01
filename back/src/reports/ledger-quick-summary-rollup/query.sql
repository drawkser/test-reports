-- Ledger Quick Summary Report - Rollup: same as ../ledger-quick-summary/query.sql, but one row per receipt
-- code across the whole range (legacy IsRollup = True: "Group By b.Code" instead of "Group By a.RDate, b.Code",
-- read back "order by aBook, aCode"). See that file for the legacy SQL, fee columns and TODOs; only the
-- differences are repeated here.
--
-- TODO(data, gap:vital-fees): VITALRECORDS rows omitted (no NXT fee column).
-- TODO(data, gap:nc-marriage-items): MARRNC rows omitted (no NXT NCCTF/DVCF columns).
-- TODO(data, gap:item-void): legacy skips voided items; NXT items have no void flag.
-- TODO(data, gap:doctype-recvcode): join on DocTypes.Code (lowest Id per code) instead of legacy RecvCode.
-- TODO(procedure): with feature UseNewQuickSummaryRollupFormat legacy calls GetLedgerQuickSummaryRollupReport instead.
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  from  "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to    "YYYY-MM-DD", last receipt day (inclusive)

SELECT
    dt.IndexCategory,                                   -- LR, NB or ESCROWCREDIT: picks the fee columns
    bt.BookName AS Book,                                -- the "category" heading of the printed group
    CAST(NULL AS CHAR(10)) AS RDay,                     -- rollup: no per-day rows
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
GROUP BY dt.IndexCategory, bt.BookName, dt.Code, dt.InstrType
-- Legacy reads the scratch table "order by aBook, aCode"; IndexCategory keeps it unique.
ORDER BY Book, dt.Code, dt.IndexCategory
