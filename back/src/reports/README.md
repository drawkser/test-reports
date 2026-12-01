# Reports

Every report is a folder with the same six files. Read one top to bottom and you know how every
other report works: **the SQL is in `query.sql`, the logic is in `build.ts`, the layout is in `pdf.ts`**.

```
county header ─┐
query.sql ─────┼─► build.ts (pure) ─► ReportData ─┬─► csv.ts ─► .csv
               │                                  └─► pdf.ts ─► .pdf
```

`framework.ts` runs these steps for every report (`defineReport()`), times each one, and logs one line per run.

## Folder layout

```
reports/
  README.md               this file
  framework.ts            ReportModule interface + defineReport() (runs, times, logs, debug)
  registry.ts             list of report modules (+ the "unavailable" legacy catalog)
  types.ts                public API shapes (catalog, params, summary, unavailable plans)
  unavailable.ts, data/   legacy reports not built yet, and the NXT gaps blocking them
  shared/
    params.ts             date range (parseDateRange, 366-day cap), 10,000-row cap, ReportInputError, and the
                          optional legacy filters: STATION_PARAM / RECEIVER_PARAM / STATION_RECEIVER_PARAMS,
                          DEPARTMENT_LOCATION_PARAMS, parseStationReceiverParams(), parseDepartmentLocation(),
                          optionalText(), optionalId()
    sql.ts                runReportQuery(): strips comments, appends the row cap, checks ? count
    county.ts             county header lines (Counties table), fetched by the framework
    money.ts              toUnits() / formatCurrency(): exact DECIMAL math, legacy "currency" format
    dates.ts              isIsoDate(), usDate() ("mm/dd/yyyy")
    csv.ts                toCsv(), csvHeaderRows()
    pdf/activeReportsLayout.ts  legacy ActiveReports fixed-section page renderer
    pdf/genericTable.ts   generic catalog-driven table (legacy ExecuteReport engine)
  _template/              the canonical six files; copy it to start a report
  <report-id>/            one folder per legacy report (70): 5 ready, the rest drafts (see "Draft vs ready")
```

### Reuse between folders

A report folder imports only from `../framework`, `../types`, `../shared/**` and its own files. One exception:
a **variant** (the same legacy class or procedure run in another mode) may import from its **base** folder
and says so in its header. Today's variants: `ach-transfer-summary` → `ach-transfer-details`,
`daily-personnel-receipts` → `daily-station-receipts`, `deposit-report-orange` → `deposit-report`,
`grantee-pike-booktype-filter` → `grantee`, `ledger-quick-summary-rollup` → `ledger-quick-summary`,
`ledger-summary-rollup` → `ledger-summary`. Anything two unrelated reports need (a param, a parser, a
formatter) goes to `shared/`, never into one report's folder.

### Header of `index.ts`

Every report's `index.ts` starts with the same comment, so the folder explains itself:

```
/**
 * <Title> (legacy RPT_X[, catalog id N]): what one run shows, and who uses it.
 *
 * Legacy: <VB class / procedure> + <ADR….Designer.vb layout, or "generic table engine">.
 * Gaps (data/gaps.json): <ids>, or none.
 * <County notes, variant/base, recommendation (retire, ask the business), TODO(params) of the screen.>
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (…)        ← only while query.sql returns no rows
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
```

Ready reports drop the "Build plan" and "PLACEHOLDER" lines.

### The six files of a report

| File | Contains | Never contains |
| --- | --- | --- |
| `index.ts` | `defineReport({...})`: meta, params, wiring, summary, filename | SQL, math, drawing |
| `query.sql` | The exact SQL, runnable in a MySQL client. Comments name each `?` and explain every join/filter in terms of the legacy report | `LIMIT` (added by the framework), formatting |
| `query.ts` | Params type, typed `Row` interface, `bindParams()` (values for each `?`, in order), `fetchRows()` | Logic |
| `build.ts` | **Pure** function `(rows, params, ctx) → Data`: formatted lines, groups, totals. Small named helpers, each commented with the legacy VB it mirrors | I/O, SQL, PDF calls, `new Date()` (use `ctx.now`) |
| `pdf.ts` | `Data → Uint8Array` in the legacy layout (positions from the legacy `.Designer.vb`) | Formatting or totals (already in Data) |
| `csv.ts` | `Data → string`, same content as the PDF | Formatting or totals |

`Data` holds display-ready strings, so both renderers just place them.

Naming: the module is `<camelId>Report`, build is `build<Name>Data`, renderers `render<Name>Pdf` / `render<Name>Csv`.
Params beyond the date range: reuse `shared/params.ts` when it has them, otherwise a local `const PARAMS:
ParamDef[]` and `function parseParams()` in index.ts.

### PDF for reports without a legacy layout

Many legacy ledger reports had no `ADR….Designer.vb`: the screen ran the stored procedure named in the
report catalog (`CALL GetCCSReports()`) and the generic engine (`g_CCSReportRepository.ExecuteReport`,
CCSControls.dll) printed the rows as a plain table from the catalog's column specs. Their `pdf.ts` calls
`renderGenericTablePdf()` from `shared/pdf/genericTable.ts` with `{ title, headerLines, columns: [{ field,
label, widthPct, align }], rows, totals?, printedAt, orientation? }` (all values display-ready strings):
same title block, "Printed …" stamp, "Page N of M" footer, pagination and clipping as the hand-made
layouts. Subtotal rows go into `rows` from build.ts; `totals` prints bold after a blank row.
In these reports the column list (`COLUMNS`) lives in `pdf.ts` and `csv.ts` imports it, so the two outputs
can't drift apart.

## The framework contract

```ts
interface ReportModule<P extends Params, Row, Data> {
  meta: { id; title; category; description; legacyName?; formats; status: 'draft' | 'ready' };
  params: ParamDef[];                              // inputs the front shows
  parseParams(body: unknown): P | string;          // string = 400 error message
  query: { sql: string; bind(params: P): SqlValue[]; fetch(conn, params: P): Promise<Row[]> };
  build(rows: Row[], params: P, ctx: BuildContext): Data;   // ctx = { title, county, now }
  summary(data: Data): ReportSummary;              // rows + totals shown in the app
  filename(params: P): string;                     // without extension
  renderPdf(data: Data): Promise<Uint8Array>;
  renderCsv(data: Data): string;
}
```

`defineReport(module)` returns the `AvailableReport` shape `index.ts` already uses (`generate()`) plus `debug()`.
`P` must be a `type` alias (e.g. `DateRangeParams`), not an `interface`, so it fits `Params`.

## Finishing a draft, step by step

Every legacy report already has a draft folder, registered in `registry.ts`. Drafts come in two kinds:

- **Ported drafts** (a `CLedger…Report.vb` + `ADR….Designer.vb` existed): query.sql, build.ts and pdf.ts are
  real ports; what's left is tagged `TODO(data|layout|params|verify)`, mostly NXT gaps.
- **Placeholder drafts** (header line "query.sql is a PLACEHOLDER"): the legacy report was a stored
  procedure printed by the generic table engine, so nothing in the VB source says what it returns. query.sql
  binds the procedure's parameters but returns no rows; the Row type, build.ts and the pdf.ts `COLUMNS` are
  guesses. They are blocked until the procedure body and the catalog row exist (gaps `legacy-procedures`,
  `report-catalog`). Step 0 below unblocks all of them at once.

0. **(Once, for all placeholder drafts) get the legacy procedures.** On a county legacy MySQL DB, with a
   read-only user: `CALL GetCCSReports();` (save both result sets: report rows with `SPName`/`PrintLayout`,
   and per-column labels/widths/alignment) and `mysqldump --routines --no-data --no-create-info
   --skip-triggers --single-transaction -h <host> -u <user> -p <legacy_schema> > routines-<county>.sql`.
   The exact steps are in the `legacy-procedures` and `report-catalog` gaps of the Build roadmap.
1. **Read the plan:** the report's "Build guide" in the app (`data/unavailable.json`), its gaps, and
   `grep -rn TODO src/reports/<report-id>`.
2. **Run it** with the debug endpoint (below): you see the SQL, bound values, rows and built data.
3. **`query.sql`:** for a placeholder, paste the procedure body in the header comment and replace the
   `WHERE FALSE` select with a port against NXT tables (never a stored procedure in the NXT DB). Then fix
   the `Row` type in query.ts, `build.ts` and the `COLUMNS` in pdf.ts (labels/widths from the catalog's
   column specs), following steps 5–8 of "Adding a new report" below.
4. **Verify** against the legacy report for the same dates (row count, every total, first/last page),
   resolve each TODO (or turn it into a `TODO(params)` follow-up), and flip `status` to `'ready'`.

## Adding a new report, step by step

1. **Find the legacy source.** In `data/unavailable.json` the report's `plan` names the legacy files and
   gaps. You need the `CLedger…Report.vb` (query + logic) and the `ADRLedger….Designer.vb` (layout), or
   the procedure body and catalog row for a generic-table report.
2. **Copy the template:** `cp -r _template <report-id>` (the id from `data/unavailable.json`, kebab-case).
3. **`index.ts`:** fill `meta` (keep `status: 'draft'`), `filename`, the header comment, and rename the
   template identifiers.
4. **`query.sql`:** write the SQL. Paste the legacy SQL in the header comment, then explain each join and
   filter with a comment. Map legacy tables to NXT ones (e.g. `rcvreceipt` → `RcvReceipts`). Return raw
   values; ORDER BY down to a unique key. Run it in a MySQL client with real dates until it's right.
5. **`query.ts`:** one field per selected column in the `Row` interface; `bindParams` returns one value
   per `?` in the order they appear in query.sql.
6. **`build.ts`:** port the legacy VB loop (usually `manipulateData()` or `Generate()`). Keep its order of
   operations and its quirks, and quote the legacy condition in a comment above each step.
7. **`pdf.ts`:** copy positions, sizes and fonts from the `.Designer.vb`; use the legacy recordset order
   for detail rows (blank spacer rows, total rows, "No records found.").
8. **`csv.ts`:** same columns and totals as the PDF.
9. **Register it:** add the export to `REPORT_MODULES` in `registry.ts`. As a draft, it's not shown to
   users yet, but you can run it with the debug endpoint (below).
10. **Verify** against the legacy report for the same dates (row count, every total, first/last page).
11. **Publish:** change `status: 'draft'` to `status: 'ready'` in `index.ts`. That one line makes the report
    available and hides its "unavailable" catalog entry (matched by id).

Run `npx tsc --noEmit` before committing.

## Draft vs ready

| | draft | ready |
| --- | --- | --- |
| Compiles, fully typed | yes | yes |
| Shown in the catalog | as **unavailable** (from `data/unavailable.json`) | as **available** |
| `POST /reports/:id` | 409 "not available yet" | generates and stores files |
| `POST /reports/:id/debug` | yes | yes |

Flipping is the single `status` line in the report's `index.ts`; `data/unavailable.json` is not edited.

## TODO conventions

Drafts mark what's missing with a tagged TODO so blockers can be counted and grepped by type:

| Tag | Use for | Example |
| --- | --- | --- |
| `TODO(data):` | Data the legacy report reads that NXT doesn't have. Add the gap id when there is one: `TODO(data, gap:<id>)` (ids in `data/gaps.json`) | `TODO(data, gap:item-void): no void flag on RcvReceiptItems` |
| `TODO(procedure):` | Logic that lives in a legacy stored procedure (or VB) and must be rebuilt in SQL or build.ts | `TODO(procedure): sp_LedgerSummary nets refunds per fund` |
| `TODO(layout):` | PDF positions, fonts, wording not yet copied from the `.Designer.vb` | `TODO(layout): column widths are placeholders` |
| `TODO(params):` | Legacy filters/modes not ported yet | `TODO(params): station and department filters` |
| `TODO(verify):` | Ported but not yet checked against legacy output or confirmed with the business | `TODO(verify): rounding of the daily total` |

```sh
grep -rn "TODO(data" src/reports            # everything blocked on missing NXT data
grep -rn "gap:item-void" src/reports        # reports blocked by one gap
grep -rlE "TODO\((data|procedure)" src/reports | xargs -n1 dirname | sort -u   # drafts with hard blockers
```

Run these from `back/`. A report is ready to flip when `grep -rnE "TODO\((data|procedure|layout|verify)"
src/reports/<report-id>` is empty. `TODO(params)` may stay on a ready report: it records a legacy filter
or mode that was knowingly left out (e.g. the receipt-number range of the ACH reports).

Write each TODO so the next developer can act on it: **what** is missing, **why** (legacy source or gap),
and **what to do** (the table/column/procedure to read, or the question to ask). One TODO per decision.

## Rules that keep outputs correct

- **Money:** DECIMAL columns come back as exact strings. Sum with `toUnits()` (bigint, 1/10000 units) and
  print with `formatCurrency()` (legacy `Format(x, "currency")`, negatives as `($1.00)`). Never `Number()`.
- **Dates:** compare receipt dates as calendar days: `>= from AND < DATE_ADD(to, INTERVAL 1 DAY)`. Select
  days with `DATE_FORMAT(x, '%Y-%m-%d')`; print with `usDate()`. The connection uses `dateStrings`, so no
  time zone conversion happens.
- **Caps:** the date range is at most 366 days (`parseDateRange`); a query returning more than 10,000 rows
  fails with a 400 asking to narrow the range (`runReportQuery` appends `LIMIT 10001`).
- **SQL comments are stripped** before the query runs (mysql2 would otherwise treat a `?` in a comment as a
  placeholder). `runReportQuery` fails loudly if the number of `?` and bound values differ.
- **`build.ts` is pure:** given the same rows, params and `ctx.now`, it returns the same Data. That's what
  makes it testable and the PDF/CSV reproducible.

## Debugging a report

### 1. The debug endpoint

`POST /reports/:id/debug` (signed-in session required, same body as generate) runs the whole pipeline,
**stores nothing**, and returns:

```jsonc
{
  "report": "daily-check-report",
  "status": "ready",                  // or "draft": drafts can be debugged too
  "params": { "from": "2026-11-01", "to": "2026-11-30" },
  "sql": "-- Daily Check Report: ...",  // query.sql as written
  "boundParams": ["2026-11-01", "2026-11-30"],
  "timings": { "countyMs": 108, "queryMs": 116, "buildMs": 1, "csvMs": 0, "pdfMs": 5, "totalMs": 230 },
  "rowCount": 272,
  "rows": [ /* first 50 raw query rows */ ],
  "data": { /* the built ReportData; arrays cut to 50 items + "… N more" */ },
  "summary": { "rows": 9, "totals": [{ "label": "Check Total", "value": "$1,234.00" }] },
  "output": { "csvBytes": 904, "pdfBytes": 3200 }
}
```

From the browser console of the signed-in app (the session cookie is sent automatically):

```js
await (await fetch('/api/reports/daily-check-report/debug', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ from: '2026-11-01', to: '2026-11-30' }),
})).json()
```

Or with curl, signing in once into a cookie jar (through the front dev server, which proxies `/api`):

```sh
curl -c jar.txt -X POST http://localhost:4321/api/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"<your user>","password":"<your password>"}'
curl -b jar.txt -X POST http://localhost:4321/api/reports/<id>/debug -H 'Content-Type: application/json' \
  -d '{"from":"2026-11-01","to":"2026-11-30"}'
```

How to read it: wrong `rowCount` or `rows` → the problem is in `query.sql` (paste `sql` + `boundParams`
into a MySQL client). Right rows but wrong `data` → `build.ts`. Right `data` but wrong file → `pdf.ts` / `csv.ts`.

### 2. Logs

Every run logs one JSON line (`wrangler dev` terminal, or Workers Logs in Cloudflare):

```json
{"event":"report.run","report":"daily-check-report","params":{"from":"2026-11-01","to":"2026-11-30"},"ok":true,"rowCount":272,"timings":{"countyMs":108,"queryMs":116,"buildMs":1,"csvMs":0,"pdfMs":5,"totalMs":230}}
```

Failures log `"ok":false` with the `stage` that failed (`county`, `query`, `build`, `csv`, `pdf`) and the
error message (via `console.error`). Debug runs log `"event":"report.debug"`.
In deployed Workers the clock only advances on I/O, so CPU-only stages (build, csv, pdf) can show `0`.

### 3. Run query.sql by hand

Open `query.sql` in any MySQL client, replace each `?` with the value from its comment (e.g. `'2026-11-01'`)
and run it. It's the exact text the report sends (minus comments, plus `LIMIT 10001`).

### 4. Test build.ts in isolation

`build` is a plain function. Feed it rows copied from the debug output:

```ts
import { buildDailyCheckData } from './daily-check-report/build';
const data = buildDailyCheckData(rows, { from: '2026-11-01', to: '2026-11-30' },
  { title: 'Daily Check Report', county: { registerLine: '', countyLine: '' }, now: new Date() });
```

### Common errors

| Message | Cause |
| --- | --- |
| `query.sql has 3 ? placeholder(s) but 2 value(s) were bound` | `bindParams` and query.sql disagree |
| `This report would have more than 10,000 rows…` (400) | Range too wide; expected for large ranges |
| `This report is not available yet` (409) on generate | The module is still `status: 'draft'` (use `/debug`) |
| `This report has no module yet` (404) on debug | Folder exists but isn't in `REPORT_MODULES` |
| Worker fails to start: `Two report modules share the same meta.id` | Copied folder kept the old id |
