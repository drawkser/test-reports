import { formatReportPageNumber, formatReportRunDateTime, renderFixedSectionReport } from './activeReportsLayout'
import type { TextBox } from './activeReportsLayout'

export interface DailyLandTransferPdfRow {
  docNo: string
  book: string
  page: string
  receiptNumber: string
  landTransferFee: string
  exciseTax: string
}

export interface DailyLandTransferPdfData {
  title: string
  registerLine: string
  countyLine: string
  rangeLine: string
  printedAt: Date
  timeZone?: string
  rows: DailyLandTransferPdfRow[]
  totals: { landTransferFee: string; exciseTax: string } | null
}

type DetailRow = Partial<DailyLandTransferPdfRow & {
  landTransferFeeTotal: string
  exciseTaxTotal: string
}>

const layout = {
  width: 14,
  height: 8.5,
  margins: { top: 0.32, bottom: 0.25, left: 0.25, right: 0.18 },
  printWidth: 13,
  headerHeight: 1.260917,
  detailHeight: 0.2083334,
  // The designer omits Height, so PageFooter uses ActiveReports 9's default.
  footerHeight: 0.25,
}

const titleBox: TextBox = { left: 5.802, top: 0, width: 3, height: 0.25, size: 14.5, align: 'center' }
const subtitleBox = { left: 5.2395, width: 4.125, height: 0.25, size: 8.5, align: 'center' } as const
const printedBox: TextBox = {
  left: 9.574, top: 0.05, width: 3.02, height: 0.2, size: 8.25, face: 'italic', align: 'right',
}
const pageNumberBox: TextBox = { left: 5.719, top: 0, width: 2.542, height: 0.2 }

const columnHeadings = [
  { label: 'Document Number', left: 0.146, width: 2.104 },
  { label: 'Book', left: 2.25, width: 0.4890001 },
  { label: 'Page', left: 3.5, width: 1.219 },
  { label: 'Receipt Number', left: 4.969, width: 2.104 },
  { label: 'Land Transfer Fee', left: 7.885, width: 2.104 },
  { label: 'Excise Tax', left: 10.49, width: 2.104 },
]
const detailControls: ReadonlyArray<{ field: keyof DetailRow; box: TextBox }> = [
  { field: 'docNo', box: { left: 0.146, top: 0, width: 1.854, height: 0.1979167 } },
  { field: 'book', box: { left: 2.25, top: 0, width: 1, height: 0.1979167 } },
  { field: 'page', box: { left: 3.5, top: 0, width: 1, height: 0.1979167 } },
  { field: 'receiptNumber', box: { left: 4.969, top: 0, width: 2.593, height: 0.1979167 } },
  { field: 'landTransferFee', box: { left: 7.897, top: 0, width: 2.092, height: 0.1979167 } },
  { field: 'exciseTax', box: { left: 10.49, top: 0, width: 2.091999, height: 0.1979167 } },
  {
    field: 'landTransferFeeTotal',
    box: { left: 7.897, top: 0, width: 2.091999, height: 0.1979167, size: 9.75, face: 'bold' },
  },
  {
    field: 'exciseTaxTotal',
    box: { left: 10.502, top: 0, width: 2.091999, height: 0.1979167, size: 9.75, face: 'bold' },
  },
]

export async function renderDailyLandTransferCollectionsPdf(data: DailyLandTransferPdfData): Promise<Uint8Array> {
  const rows: DetailRow[] = data.rows.length ? [...data.rows] : [{ landTransferFee: 'No matching records.' }]
  if (data.rows.length && data.totals) {
    rows.push({}, {
      landTransferFeeTotal: data.totals.landTransferFee,
      exciseTaxTotal: data.totals.exciseTax,
    })
  }
  const printed = formatReportRunDateTime(data.printedAt, data.timeZone ?? 'America/New_York')

  return renderFixedSectionReport({
    title: data.title,
    layout,
    rows,
    header(section) {
      section.text(titleBox, data.title)
      section.text({ ...subtitleBox, top: 0.3125, face: 'bold' }, data.registerLine)
      section.text({ ...subtitleBox, top: 0.5, face: 'bold' }, data.countyLine)
      section.text({ ...subtitleBox, top: 0.6875 }, data.rangeLine)
      for (const { label, left, width } of columnHeadings) {
        section.text({ left, top: 0.9900001, width, height: 0.1979167, size: 11.25, face: 'bold' }, label)
      }
      section.horizontalLine(0, 1.188, 12.792, 1)
      section.text(printedBox, `Printed ${printed}`)
    },
    detail(section, row) {
      for (const { field, box } of detailControls) {
        section.text(box, row[field] ?? '')
      }
    },
    footer(section, numbering) {
      section.text(pageNumberBox, formatReportPageNumber(numbering))
    },
  })
}
