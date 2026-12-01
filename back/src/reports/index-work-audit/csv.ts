import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { IndexWorkAuditData } from './build';

const COLUMNS = ['Date', 'Doc No', 'Indexed By', 'Rekeyed By', 'Reviewed By', 'Edits'];

/** One row per document; its change-audit lines joined with " | ". */
export function renderIndexWorkAuditCsv({ header, days }: IndexWorkAuditData): string {
	const rows: CsvValue[][] = days.flatMap((d) =>
		d.lines.map((l) => [d.date, l.docNo, l.indexer, l.rekeyer, l.reviewer, l.changeAudit.join(' | ')]),
	);
	return toCsv([...csvHeaderRows(header), COLUMNS, ...(rows.length ? rows : [['', '', 'No records found.']])]);
}
