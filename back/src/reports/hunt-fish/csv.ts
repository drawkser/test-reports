import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { HuntFishBlock, HuntFishData } from './build';

const COLUMNS = ['Type', 'Item', 'Fees', 'Count'];

const block = (name: string, total: string, b: HuntFishBlock): CsvValue[][] => [
	...b.lines.map((l) => [name, l.label, l.fees, l.count]),
	['', total, b.totalFees, b.totalCount],
	[],
];

export function renderHuntFishCsv({ header, licenses, stamps, reportTotal }: HuntFishData): string {
	return toCsv([
		...csvHeaderRows(header),
		COLUMNS,
		...block('License', 'Licenses Total', licenses),
		...block('Stamp', 'Stamps Total', stamps),
		['', 'Report Total', reportTotal],
	]);
}
