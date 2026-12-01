/** DRAFT. CSV with the same records as the PDF (shared with the rollup). */
import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { QuickSummaryData, QuickSummaryLine } from './build';

/** First column holds whichever of category / date / heading the legacy record fills. */
const cells = (l: QuickSummaryLine): CsvValue[] => [
	l.category ?? l.rDate ?? l.genericHeader ?? '',
	l.code, l.name, l.count ?? l.totals, l.lineTotal,
	l.fee1 ?? l.feeL1, l.fee2 ?? l.feeL2, l.fee3 ?? l.feeL3, l.fee4 ?? l.feeL4,
];

export function renderQuickSummaryCsv({ header, lines, rollup }: QuickSummaryData): string {
	const columns = [rollup ? 'Category' : 'Date', 'Receipt Code', 'Name', 'Count', 'Total', 'Fee 1', 'Fee 2', 'Fee 3', 'Fee 4'];
	return toCsv([...csvHeaderRows(header), columns, ...lines.map(cells)]);
}
