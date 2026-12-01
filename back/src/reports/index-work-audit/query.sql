-- Index Audit Report: one row per "document indexed" event in the date range, with who indexed, re-keyed and
-- reviewed the document.
--
-- Legacy source: CDALWorkflow.vb GetWorkAuditReportRS(), which ran
--   INSERT INTO temp_workaudit SELECT left(starttime,10), DocNo, '', '', '' FROM IndexingWork
--     WHERE Left(StartTime,10) BETWEEN From AND To AND WorkType = 10 (index);
--   UPDATE temp_workaudit t, IndexingWork iw, Users u SET t.Indexer  = u.User WHERE iw.DocNo = t.DocNo AND iw.WorkType = 10 ...
--   (same for Rekeyer with WorkType 20 and Reviewer with WorkType 30)
--   SELECT * FROM temp_workaudit ORDER BY date, docno
--   SELECT t.date, a.* FROM IndexAudit a, temp_workaudit t WHERE a.DocumentID = t.DocNo ORDER BY t.Date, t.DocNo
-- NXT: legacy IndexingWork → LandRecordAudits status transitions (NewStatus 1 Indexed, 2 ReKeyed, 3 Reviewed);
-- Users.Username is the legacy Users.User.
--
-- Parameters (bound in this order by query.ts):
--   1st ?  from  "YYYY-MM-DD", first indexing day (inclusive)
--   2nd ?  to    "YYYY-MM-DD", last indexing day (inclusive)
--
-- TODO(data, gap:indexing-history): legacy IndexingWork / IndexAudit history was not migrated; documents indexed
--   before NXT have no LandRecordAudits rows and do not appear.
-- TODO(verify): LandRecordAudits has no index on (NewStatus, CreatedAt); check the plan on a full county DB.
-- To run it by hand, replace the two ? with dates, e.g. '2026-11-01' and '2026-11-30'.

SELECT
    a.Id AS AuditId,
    DATE_FORMAT(a.CreatedAt, '%Y-%m-%d') AS WorkDay,    -- legacy left(IndexingWork.StartTime, 10)
    lr.DocNo,
    -- Legacy UPDATE ... WorkType = 10/20/30: the user of the (latest) transition to each status.
    (SELECT u.Username FROM LandRecordAudits x JOIN Users u ON u.Id = x.UserId
      WHERE x.LandRecordId = lr.Id AND x.NewStatus = 1 ORDER BY x.CreatedAt DESC, x.Id DESC LIMIT 1) AS Indexer,
    (SELECT u.Username FROM LandRecordAudits x JOIN Users u ON u.Id = x.UserId
      WHERE x.LandRecordId = lr.Id AND x.NewStatus = 2 ORDER BY x.CreatedAt DESC, x.Id DESC LIMIT 1) AS Rekeyer,
    (SELECT u.Username FROM LandRecordAudits x JOIN Users u ON u.Id = x.UserId
      WHERE x.LandRecordId = lr.Id AND x.NewStatus = 3 ORDER BY x.CreatedAt DESC, x.Id DESC LIMIT 1) AS Reviewer,
    -- TODO(procedure): legacy listed every IndexAudit row of the document (ChangeTime, FieldDescriptor,
    --   OriginalValue, NewValue, ChangerName). NXT keeps snapshots instead (LandRecordAuditParties /
    --   LandRecordAuditDescriptions / LandRecordAuditRefs per audit, plus LandRecordAudits.DescriptionChanges):
    --   diff consecutive snapshots into "<field> before edit: '..', after edit: '..'" lines. Agree the format
    --   with the indexing supervisor first.
    NULL AS ChangeAudit
FROM LandRecordAudits a
JOIN LandRecords lr ON lr.Id = a.LandRecordId
WHERE
    a.NewStatus = 1                                     -- legacy WorkType = 10 (index)
    AND a.CreatedAt >= ?                                -- from
    AND a.CreatedAt < DATE_ADD(?, INTERVAL 1 DAY)       -- to (inclusive)
ORDER BY WorkDay, lr.DocNo, a.Id
