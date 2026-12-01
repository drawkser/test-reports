-- Print Check Leader Page: NOT A REPORT (a fixed cover sheet). Reads nothing from the database.
--
-- RECOMMENDATION: ask whether NXT's check-scanning workflow still needs a batch separator page. If yes, offer
-- it as a static PDF download in NXT (no report run needed); if not, remove it from the catalog.
--
-- Legacy source: ctlLedgerReports.vb / modGlobalObjects.vb: the dispatch value is the literal
-- "CCS Check Leader Page"; the QR engine renders it to CheckLeaderPage.png and CCSPrinting sends the image to
-- the portrait report printer. No query runs. This one-row SELECT only carries that literal.

SELECT 'CCS Check Leader Page' AS LeaderText
