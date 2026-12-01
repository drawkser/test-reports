import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { TransferData } from './build';

const COLUMNS = [
	'Date', 'District', 'Map', 'Parcel', 'Book', 'Page', 'Character Of Interest Conveyed', 'Original Quantity',
	'Part Conveyed', 'Exceptions and Reservation', 'Original Remarks', 'Grantors', 'Grantees',
];

/** One row per document; grantors and grantees joined with "; ". */
export function renderTransferCsv({ header, title, items }: TransferData): string {
	const rows: CsvValue[][] = items.map((i) => [
		i.date, i.district, i.map, i.parcel, i.book, i.page, i.characterOfInterestConveyed, i.originalQuantity,
		i.partConveyed, i.exceptionsAndReservations, i.originalRemarks, i.grantors.join('; '), i.grantees.join('; '),
	]);
	const body = rows.length ? rows : [['Found no matching records']];
	return toCsv([...csvHeaderRows({ ...header, title }), COLUMNS, ...body]);
}
