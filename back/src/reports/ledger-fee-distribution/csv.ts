/** DRAFT. CSV with the same lines as the PDF. */
import { csvHeaderRows, toCsv } from '../shared/csv';
import type { FeeDistributionData } from './build';

export function renderFeeDistributionCsv({ header, lines }: FeeDistributionData): string {
	const rows = lines.length ? lines.map((l) => [l.label, l.value]) : [['No records found.']];
	return toCsv([...csvHeaderRows(header), ['Fee', 'Amount'], ...rows]);
}
