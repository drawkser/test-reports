import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { DeedOfConveyanceData, DeedPartyLine } from './build';

const COLUMNS = ['Doc No', 'Date', 'Book', 'Page', 'Description', 'Valuation', 'Party', 'Code', 'Surname', 'Given1', 'Given2'];

/** One row per party (deed columns repeated), or one row for a deed without parties. */
export function renderDeedOfConveyanceCsv({ header, deeds, valuationTotal }: DeedOfConveyanceData): string {
	const rows: CsvValue[][] = [...csvHeaderRows(header), COLUMNS];
	for (const d of deeds) {
		const deed = [d.docNo, d.date, d.book, d.page, d.description, d.valuation];
		const party = (role: string, p: DeedPartyLine) => [...deed, role, p.code, p.surname, p.given1, p.given2];
		const parties = [...d.grantors.map((p) => party('Grantor', p)), ...d.grantees.map((p) => party('Grantee', p))];
		rows.push(...(parties.length ? parties : [deed]));
	}
	rows.push(...(deeds.length ? [[], ['', '', '', '', 'Valuation Total:', valuationTotal]] : [['No Records Found.']]));
	return toCsv(rows);
}
