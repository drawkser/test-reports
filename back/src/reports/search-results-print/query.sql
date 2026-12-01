-- Search Results Printout: NOT A REPORT.
--
-- RECOMMENDATION: remove it from the reports catalog. Legacy RPT_SEARCH_RESULTS_PRINT printed whatever rows a
-- search screen was showing; no Ledger Reports menu entry dispatches it (only commented-out code and
-- frmVitalSearch reference the id), and the working legacy printouts use search-specific layouts (e.g. ADRVRSearch).
-- If users need to print search results, add print/export to the NXT search screens (client side) instead.
--
-- TODO(data, gap:not-a-report): there is no query to port; this placeholder returns no rows.

SELECT CAST(NULL AS CHAR) AS ResultText
FROM DUAL
WHERE FALSE
