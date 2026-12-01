-- TODO: <Report title>: one row per <what one row is, e.g. "receipt item", "check">.
--
-- Legacy source: TODO <CLedger...Report.vb> (<method>), which ran:
--   TODO paste the legacy SQL here (or the stored procedure call and its arguments),
--   so a reader can compare it with the NXT query below line by line.
--
-- Parameters (bound in this order by query.ts → bindParams):
--   1st ?  from  "YYYY-MM-DD", first receipt day (inclusive)
--   2nd ?  to    "YYYY-MM-DD", last receipt day (inclusive)
--
-- Rules:
--   * Do not add a LIMIT: the framework appends the 10,000-row cap.
--   * Comments are stripped before the query runs, so explain every join and filter here.
--   * Return raw values (DECIMAL as-is, dates as 'YYYY-MM-DD' strings); format in build.ts.
-- To run it by hand, replace each ? with a value, e.g. '2026-11-01' and '2026-11-30'.
--
-- TODO(data): name each legacy table/column NXT doesn't have yet, e.g.
--   "TODO(data, gap:item-void): legacy ri.isvoid has no NXT column; voided items are included".
-- TODO(procedure): if the legacy report calls a stored procedure, describe what it computes and
--   rebuild it here (or in build.ts if it's row-by-row logic).

SELECT
    r.Id AS ReceiptId,
    r.ReceiptNumber,
    DATE_FORMAT(r.ReceiptDate, '%Y-%m-%d') AS ReceiptDay,
    r.RcvReceiptTotal AS Total                          -- TODO(verify): replace with the columns the legacy report prints
FROM RcvReceipts r
WHERE
    -- Receipt date range as whole calendar days (no time zone conversion).
    r.ReceiptDate >= ?                                  -- from
    AND r.ReceiptDate < DATE_ADD(?, INTERVAL 1 DAY)     -- to (inclusive: before the next day)
-- Always ORDER BY down to a unique key so the output is reproducible.
ORDER BY r.ReceiptDate, r.ReceiptNumber, r.Id
