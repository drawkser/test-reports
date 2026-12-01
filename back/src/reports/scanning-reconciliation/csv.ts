import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { ScanReconData } from './build';

const COLUMNS = ['Doc #', 'Book', 'Page', 'Recorded Date', 'Recorded Page Count', 'Indexing Status', 'Scan Date', 'Scanned Page Count', 'Scan Errors'];

export function renderScanReconCsv({ header, lines, totals }: ScanReconData): string {
	const lineRows: CsvValue[][] = lines.map((l) => [
		l.docNo, l.book, l.page, l.recordedDate, l.recordedPageCount, l.indexStatus, l.scanDate, l.scannedPageCount, l.scanErrors,
	]);
	const footer: CsvValue[][] = [
		[],
		['', '', '', 'Total Docs:', totals.docs],
		['', '', '', 'Total Recorded Pages:', totals.recordedPages],
		['', '', '', 'Total Scanned Pages:', totals.scannedPages],
	];
	return toCsv([...csvHeaderRows(header), COLUMNS, ...lineRows, ...footer]);
}
