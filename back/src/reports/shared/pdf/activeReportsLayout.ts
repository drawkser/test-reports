/**
 * Shared renderer for legacy ActiveReports "fixed section" layouts: every page gets a page header,
 * as many fixed-height detail rows as fit, and a page footer. Positions are in inches, measured from
 * the designer (.Designer.vb) of the legacy report, so a report's pdf.ts mostly copies numbers.
 */
import {
  clip,
  endPath,
  PDFDocument,
  popGraphicsState,
  pushGraphicsState,
  rectangle,
  StandardFonts,
} from 'pdf-lib'
import type { PDFPage } from 'pdf-lib'

// Windows Arial uses a cell ascent of 1854 design units per 2048-unit em.
const arialAscent = 1854 / 2048

/** Time zone used for the "Printed …" stamp on every report. */
export const REPORT_TIME_ZONE = 'America/New_York'

export function inchesToPoints(inches: number): number {
  return inches * 72
}

export interface TextBox {
  left: number
  top: number
  width: number
  height: number
  size?: number
  face?: 'regular' | 'bold' | 'italic'
  align?: 'left' | 'center' | 'right'
}

export interface SectionCanvas {
  text: (box: TextBox, value: string) => void
  horizontalLine: (left: number, top: number, width: number, weight: number) => void
}

export interface PageNumberInfo {
  pageNumber: number
  pageCount: number
}

export interface FixedSectionLayout {
  width: number
  height: number
  margins: { top: number; bottom: number; left: number; right: number }
  printWidth: number
  headerHeight: number
  detailHeight: number
  footerHeight: number
}

interface FixedSectionReport<Row> {
  title: string
  layout: FixedSectionLayout
  rows: readonly Row[]
  header: (section: SectionCanvas, page: PageNumberInfo) => void
  detail: (section: SectionCanvas, row: Row) => void
  footer: (section: SectionCanvas, page: PageNumberInfo) => void
}

export async function renderFixedSectionReport<Row>({
  title, layout, rows, header, detail, footer,
}: FixedSectionReport<Row>): Promise<Uint8Array> {
  const { width, height, margins, printWidth, headerHeight, detailHeight, footerHeight } = layout
  const detailTop = margins.top + headerHeight
  const footerTop = height - margins.bottom - footerHeight
  const rowsPerPage = Math.floor((footerTop - detailTop) / detailHeight)
  if (detailHeight <= 0 || rowsPerPage < 1 || printWidth > width - margins.left - margins.right) {
    throw new RangeError('Report sections do not fit the printable page')
  }

  const document = await PDFDocument.create()
  document.setTitle(title)
  const fonts = {
    regular: await document.embedFont(StandardFonts.Helvetica),
    bold: await document.embedFont(StandardFonts.HelveticaBold),
    italic: await document.embedFont(StandardFonts.HelveticaOblique),
  }
  // All three Helvetica faces use WinAnsi. Replace unencodable characters so
  // an out-of-repertoire character in a record cannot prevent the report printing.
  const supported = new Set(fonts.regular.getCharacterSet())

  function sectionCanvas(page: PDFPage, sectionTop: number): SectionCanvas {
    const xAt = (left: number) => inchesToPoints(margins.left + left)
    const yAt = (top: number) => page.getHeight() - inchesToPoints(sectionTop + top)

    return {
      text(box, value) {
        if (!value) return

        const characters = Array.from(value.normalize('NFC').replace(/[\r\n\t]+/g, ' '), character =>
          supported.has(character.codePointAt(0)!) ? character : '?',
        )
        const font = fonts[box.face ?? 'regular']
        const size = box.size ?? 10
        const left = xAt(box.left)
        const top = yAt(box.top)
        const width = inchesToPoints(box.width)
        const height = inchesToPoints(box.height)
        let x = left
        if (box.align === 'center' || box.align === 'right') {
          // drawText positions glyphs without kerning. Measure those same advances.
          const textWidth = characters.reduce((sum, character) => sum + font.widthOfTextAtSize(character, size), 0)
          x += (width - textWidth) / (box.align === 'center' ? 2 : 1)
        }

        page.pushOperators(pushGraphicsState(), rectangle(left, top - height, width, height), clip(), endPath())
        page.drawText(characters.join(''), { font, size, x, y: top - size * arialAscent })
        page.pushOperators(popGraphicsState())
      },
      horizontalLine(left, top, width, weight) {
        const y = yAt(top)
        page.drawLine({
          start: { x: xAt(left), y },
          end: { x: xAt(left + width), y },
          thickness: weight,
        })
      },
    }
  }

  const pageCount = Math.max(1, Math.ceil(rows.length / rowsPerPage))
  for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
    const page = document.addPage([inchesToPoints(width), inchesToPoints(height)])
    const numbering = { pageNumber: pageIndex + 1, pageCount }
    header(sectionCanvas(page, margins.top), numbering)
    const start = pageIndex * rowsPerPage
    rows.slice(start, start + rowsPerPage).forEach((row, slot) => {
      detail(sectionCanvas(page, detailTop + slot * detailHeight), row)
    })
    footer(sectionCanvas(page, footerTop), numbering)
  }

  return document.save()
}

// ActiveReports' .NET pattern MM/dd/yyyy hh:mm:ss uses a 12-hour clock without AM/PM.
export function formatReportRunDateTime(date: Date, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h12',
  })
  const parts = Object.fromEntries(formatter.formatToParts(date).map(({ type, value }) => [type, value]))
  return `${parts.month}/${parts.day}/${parts.year.padStart(4, '0')} ${parts.hour}:${parts.minute}:${parts.second}`
}

export function formatReportPageNumber({ pageNumber, pageCount }: PageNumberInfo): string {
  return `Page ${pageNumber} of ${pageCount}`
}
