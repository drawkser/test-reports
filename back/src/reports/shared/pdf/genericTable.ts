/**
 * Generic table PDF: the NXT equivalent of the legacy generic report engine
 * (`g_CCSReportRepository.ExecuteReport(dt, True)` in CCSControls.dll).
 *
 * In the old CCS Workstation many ledger reports had no hand-made ActiveReports layout. The screen ran
 * the report's stored procedure (its name comes from the report catalog, `CALL GetCCSReports()`) and
 * handed the DataTable to the engine, which printed it as a plain table from the catalog's column
 * specs (label, width %, alignment) with a title block and a "Page N of M" footer. This module prints
 * the same kind of table on top of `renderFixedSectionReport`, so it paginates, clips and stamps pages
 * exactly like the hand-made legacy layouts.
 *
 * Callers pass display-ready strings (formatting and totals happen in build.ts). Grouping/subtotals of
 * the legacy engine are not modelled separately: build.ts inserts subtotal rows into `rows` and puts
 * the grand total in `totals` (printed bold after a blank row).
 */
import {
  formatReportPageNumber,
  formatReportRunDateTime,
  REPORT_TIME_ZONE,
  renderFixedSectionReport,
  type FixedSectionLayout,
  type TextBox,
} from './activeReportsLayout'

export interface GenericColumn {
  /** Key of the value in each row (usually the procedure's column name). */
  field: string
  label: string
  /** Share of the printable width, as the catalog stores it (e.g. 12.5). Normalized if they don't add up to 100. */
  widthPct: number
  align?: 'left' | 'center' | 'right'
}

export interface GenericTableData {
  title: string
  /** Lines under the title: county register/county lines, date range, filters. Empty strings are skipped. */
  headerLines: string[]
  columns: GenericColumn[]
  rows: Record<string, string>[]
  /** Optional totals row, keyed by column field, printed bold after a blank row. */
  totals?: Record<string, string>
  printedAt: Date
  /** Catalog PrintLayout ("PORTRAIT" picked the portrait printer in ctlLedgerReports.vb). Default landscape. */
  orientation?: 'portrait' | 'landscape'
}

// TODO(layout): the engine's paper size, margins and fonts are inside CCSControls.dll (not in the source
// tree). Letter paper, 0.25" margins and 8.25pt text (the size the hand-made ledger layouts use) are guesses.
const PAGE = { landscape: { width: 11, height: 8.5 }, portrait: { width: 8.5, height: 11 } } as const
const MARGINS = { top: 0.3, bottom: 0.25, left: 0.25, right: 0.25 }
const LINE = 0.2
const FONT_SIZE = 8.25
const CELL_PAD = 0.04

type PrintedRow = { cells: Record<string, string>; bold?: boolean; noRecords?: boolean }

function tableRows({ rows, totals }: GenericTableData): PrintedRow[] {
  // TODO(layout): legacy wording when the procedure returns no rows.
  if (!rows.length) return [{ cells: {}, noRecords: true }]
  const printed: PrintedRow[] = rows.map((cells) => ({ cells }))
  if (totals) printed.push({ cells: {} }, { cells: totals, bold: true })
  return printed
}

export async function renderGenericTablePdf(data: GenericTableData): Promise<Uint8Array> {
  const page = PAGE[data.orientation ?? 'landscape']
  const printWidth = page.width - MARGINS.left - MARGINS.right
  const headerLines = data.headerLines.filter(Boolean)
  // Title (0.3") + one line per header line + gap + column labels + rule.
  const labelsTop = 0.35 + headerLines.length * LINE + 0.1
  const layout: FixedSectionLayout = {
    ...page,
    margins: MARGINS,
    printWidth,
    headerHeight: labelsTop + LINE + 0.1,
    detailHeight: LINE,
    footerHeight: 0.25,
  }

  // Column boxes from the catalog percentages, normalized so the table always spans the printable width.
  const pctSum = data.columns.reduce((sum, c) => sum + Math.max(c.widthPct, 0), 0) || 1
  let left = 0
  const boxes = data.columns.map((c) => {
    const width = (Math.max(c.widthPct, 0) / pctSum) * printWidth
    const box = { field: c.field, label: c.label, align: c.align ?? 'left', left: left + CELL_PAD, width: Math.max(width - 2 * CELL_PAD, 0.01) }
    left += width
    return box
  })

  const printed = formatReportRunDateTime(data.printedAt, REPORT_TIME_ZONE)
  const cell = (box: (typeof boxes)[number], top: number, face: TextBox['face']): TextBox =>
    ({ left: box.left, width: box.width, top, height: LINE, size: FONT_SIZE, face, align: box.align })

  return renderFixedSectionReport<PrintedRow>({
    title: data.title,
    layout,
    rows: tableRows(data),
    header(section) {
      section.text({ left: 0, top: 0, width: printWidth, height: 0.3, size: 14, align: 'center' }, data.title)
      section.text({ left: printWidth - 3, top: 0.05, width: 3, height: LINE, size: FONT_SIZE, face: 'italic', align: 'right' }, `Printed ${printed}`)
      headerLines.forEach((line, i) => {
        section.text({ left: 0, top: 0.35 + i * LINE, width: printWidth, height: LINE, size: FONT_SIZE, face: 'bold', align: 'center' }, line)
      })
      for (const box of boxes) section.text(cell(box, labelsTop, 'bold'), box.label)
      section.horizontalLine(0, labelsTop + LINE + 0.02, printWidth, 1)
    },
    detail(section, row) {
      if (row.noRecords) {
        section.text({ left: 0, top: 0, width: printWidth, height: LINE, size: FONT_SIZE }, 'No records found.')
        return
      }
      for (const box of boxes) section.text(cell(box, 0, row.bold ? 'bold' : 'regular'), row.cells[box.field] ?? '')
    },
    footer(section, numbering) {
      section.text({ left: 0, top: 0, width: printWidth, height: LINE, size: FONT_SIZE, align: 'center' }, formatReportPageNumber(numbering))
    },
  })
}
