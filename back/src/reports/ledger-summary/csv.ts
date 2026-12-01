import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { LedgerSummaryData, SummaryLine } from './build';

/** Same row order as the PDF. Fee columns are positional (their labels are on each category row). */
function row(line: SummaryLine): CsvValue[] {
	switch (line.kind) {
		case 'category':
			return [line.book, '', '', '', '', ...line.feeLabels];
		case 'item':
			return [line.date, line.code, line.name, line.count, line.lineTotal, ...line.fees];
		case 'totals':
			return ['', line.label, '', line.count, line.lineTotal, ...line.fees];
		case 'reportTotals':
			return ['', 'Report Totals', '', line.count, line.lineTotal];
		case 'grandTotal':
			return ['', line.label, '', line.amount];
		case 'blank':
			return [];
	}
}

/** Shared with ledger-summary-rollup. */
export function renderLedgerSummaryCsv(data: LedgerSummaryData): string {
	const { header, lines, noRecords, rollup, departmentLine, locationLine } = data;
	const columns = [rollup ? 'Category' : 'Date', 'Receipt Code', 'Name', 'Count', 'Total', 'Fees...'];
	const filters: CsvValue[][] = departmentLine || locationLine ? [[departmentLine], [locationLine], []] : [];
	const body: CsvValue[][] = noRecords ? [['No records found']] : lines.map(row);
	return toCsv([...csvHeaderRows(header), ...filters, columns, ...body]);
}
