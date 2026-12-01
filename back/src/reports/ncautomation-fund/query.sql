-- NC Automation Fund Report: one row per deposit (receipt) day with the amounts the statutory formula needs.
-- build.ts applies the formula (supplemental retirement, marriage deduction, subject amount, 10% fund).
--
-- Legacy source: CDalLedger.vb GetNCAutomationFundData(From, To, ..., "ML", 25, 10, UserName), which ran
-- one query per amount, each GROUP BY rt.ReceiptDate:
--   ors:  SELECT ReceiptDate, Sum(rt.ReceiptTotal) FROM rcvreceipt rt, rcvreceiptitem rit WHERE <range> [receiver]
--         (no join condition in date mode: every receipt was multiplied by every item. Not reproduced.)
--   ors2: Count(nbt.ReceiptItemID) of no-book items with nbt.Kind = 'ML' and rit.IsVoid = 0  → marriage licenses
--   ors3: Sum(lrt.XFerStamps), Sum(lrt.FloodplainMappingFee) of land-record items, rit.IsVoid = 0
--   ors4: Count of rcvmarrncreceiptitem lines written into LessEscrowCredit (legacy bug; not reproduced)
--   ors5: Sum(linetotal) of escrow-credit items (only with the UserAccounting feature)  → LessEscrowCredit
--
-- Parameters (bound in this order by query.ts; the receipt filter is repeated for the item sub-query):
--   1st/5th ?  from      "YYYY-MM-DD", first receipt day (inclusive)
--   2nd/6th ?  to        "YYYY-MM-DD", last receipt day (inclusive)
--   3rd/7th ?  receiver  RcvReceipts.ReceiverName, '' = all receivers
--   4th/8th ?  receiver  same value again
--
-- TODO(params): the legacy "By Transaction ID" mode (RcvReceiptItems.Id between two ids) is not ported.
-- To run it by hand, replace the ? with e.g. '2026-11-01', '2026-11-30', '', '' (twice).

SELECT
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS DepositDay,
    SUM(r.RcvReceiptTotal) AS TotalDeposit,
    COALESCE(SUM(i.LessTax), 0) AS LessTax,
    COALESCE(SUM(i.LessFloodplain), 0) AS LessFloodplain,
    COALESCE(SUM(i.MarriageLicenseCount), 0) AS MarriageLicenseCount,
    COALESCE(SUM(i.LessEscrowCredit), 0) AS LessEscrowCredit
FROM RcvReceipts r
LEFT JOIN (
    -- Item amounts per receipt (for the receipts in range only).
    SELECT
        ri.RcvReceiptId,
        -- Land-record items (legacy rcvlandrecordsreceiptitem): NXT items with a Book or Page.
        SUM(CASE WHEN NOT (ri.Book IS NULL AND ri.Page IS NULL) THEN ri.XferStamps ELSE 0 END) AS LessTax,
        SUM(CASE WHEN NOT (ri.Book IS NULL AND ri.Page IS NULL) THEN ri.FloodplainMappingFee ELSE 0 END) AS LessFloodplain,
        -- Legacy counts no-book items of kind 'ML' (hard-coded in CLedgerNCAutomationFundReport.vb).
        -- TODO(data, gap:nc-marriage-items): confirm NXT sells NC marriage licenses as no-book items with DocType 'ML'.
        COUNT(CASE WHEN ri.Book IS NULL AND ri.Page IS NULL AND ri.DocType = 'ML' THEN 1 END) AS MarriageLicenseCount,
        -- Legacy rcvescrowcreditreceiptitem: NXT items referenced by an escrow-credit account transaction.
        -- TODO(verify): legacy only subtracted these with the UserAccounting feature enabled.
        SUM(CASE WHEN EXISTS (SELECT 1 FROM AccountTransactions t WHERE t.EscrowCreditReceiptItemId = ri.Id)
                 THEN ri.LineTotal ELSE 0 END) AS LessEscrowCredit
        -- TODO(data, gap:item-void): legacy excluded voided items (rit.IsVoid = 0); NXT items cannot be voided.
    FROM RcvReceiptItems ri
    JOIN RcvReceipts rr ON rr.Id = ri.RcvReceiptId
    WHERE rr.ReceiptDate >= ?                                   -- from
      AND rr.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)          -- to (inclusive)
      AND (? = '' OR rr.ReceiverName = ?)                       -- receiver
    GROUP BY ri.RcvReceiptId
) i ON i.RcvReceiptId = r.Id
WHERE
    r.ReceiptDate >= ?                                          -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)             -- to (inclusive)
    AND (? = '' OR r.ReceiverName = ?)                          -- receiver
GROUP BY DepositDay
ORDER BY DepositDay
