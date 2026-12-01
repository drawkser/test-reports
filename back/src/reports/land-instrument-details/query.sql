-- Ledger - Land Instrument Details: one row per land instrument dated in the range that has an Amount in
-- its additional index data, with its first grantor and first grantee.
--
-- Legacy source: CLedgerLandInstrDetailsRpt (CLedgerLandInstrumentDetailsReport.vb) Generate(), which ran
--   create temporary table t select DocNo, Code, Grantor, GrantorGiven1, GrantorGiven2, Grantee, GranteeGiven1,
--     GranteeGiven2, Date, Book, Page, Kind, `Desc`, '' as Amount, idx_4..idx_9
--   from index1 (+ insert ... from indexunverified)
--   where date >= From and date <= To and isorfirstparty=1 and iseefirstparty=1;
--   update t, additionalindexdata aid set t.amount = aid.amount where t.docno = aid.docno;
--   select * from t order by docno
-- and printed only rows with Trim(amount) <> '' (that filter is done here in SQL instead).
-- Legacy index1 + indexunverified → NXT LandRecords (one row per document); parties → LandRecordParties.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from  "YYYY-MM-DD", first instrument date (inclusive)
--   2nd ?  to    "YYYY-MM-DD", last instrument date (inclusive)
--
-- To run it by hand, replace the two ? with dates, e.g. '2026-10-01' and '2026-10-31'.

SELECT
    lr.Id AS LandRecordId,
    lr.DocNo,
    DATE_FORMAT(lr.Date, '%Y-%m-%d') AS RecordDay,
    lr.Book,
    lr.Page,
    lr.Kind,
    lr.`Desc` AS Description,
    aid.Amount,                                 -- varchar(30) in NXT: parsed in build.ts
    gor.Name AS GrantorName,
    gor.Given AS GrantorGiven,
    gor.Category AS GrantorCategory,            -- 'F' firm / 'I' individual (legacy Left(Code, 1))
    -- TODO(data, gap:party-annotations): legacy printed the firm (IDX_4) or given-name (IDX_6) status;
    --   NXT has one Status per party, which may be blank for migrated records.
    gor.Status AS GrantorStatus,
    gee.Name AS GranteeName,
    gee.Given AS GranteeGiven,
    gee.Category AS GranteeCategory,            -- legacy Right(Code, 1)
    gee.Status AS GranteeStatus                 -- TODO(data, gap:party-annotations): legacy IDX_5 / IDX_8
FROM LandRecords lr
JOIN LandRecordAdditionalIndexData aid ON aid.LandRecordId = lr.Id
-- Legacy isorfirstparty / iseefirstparty: NXT dropped those flags; the first active party of each type
-- by Seq is used instead. TODO(verify): matches the legacy "first party" for migrated records
-- (alternative: LandRecordPartyPairs with the lowest DisplayOrder).
LEFT JOIN LandRecordParties gor ON gor.Id = (
    SELECT p.Id FROM LandRecordParties p
    WHERE p.LandRecordId = lr.Id AND p.Type = 'OR' AND p.IsActive = 1
    ORDER BY p.Seq IS NULL, p.Seq, p.Id LIMIT 1)
LEFT JOIN LandRecordParties gee ON gee.Id = (
    SELECT p.Id FROM LandRecordParties p
    WHERE p.LandRecordId = lr.Id AND p.Type = 'EE' AND p.IsActive = 1
    ORDER BY p.Seq IS NULL, p.Seq, p.Id LIMIT 1)
WHERE
    lr.Date >= ?                                        -- from
    AND lr.Date < DATE_ADD(?, INTERVAL 1 DAY)           -- to (inclusive)
    AND TRIM(aid.Amount) <> ''                          -- legacy: If Trim(amount) <> "" Then print
ORDER BY lr.DocNo, lr.Id
