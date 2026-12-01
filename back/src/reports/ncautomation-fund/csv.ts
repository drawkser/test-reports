import { csvHeaderRows, toCsv, type CsvValue } from '../shared/csv';
import type { AutomationFundData, AutomationFundLine } from './build';

const COLUMNS = [
	'Deposit Date', 'Total Deposit', 'Less Excise Tax', 'Less 1.5% Supp Ret', 'Less Fldpln Mapping',
	'# Marriage Licenses', 'Less Marriage', 'Total Subject To 10%', 'Automation Fund',
];

const line = (l: AutomationFundLine): CsvValue[] => [
	l.depositDate || l.boldTotal, l.totalDeposit, l.lessTax, l.lessSuppRet, l.lessFloodplain,
	l.marriageLicenseCount, l.lessMarriages, l.totalSubject, l.automationFund,
];

export function renderAutomationFundCsv({ header, months, reportTotal }: AutomationFundData): string {
	const rows: CsvValue[][] = [...csvHeaderRows(header), COLUMNS];
	if (!months.length) return toCsv([...rows, ['No records']]);
	for (const m of months) rows.push(...m.days.map(line), line(m.total), []);
	rows.push(line(reportTotal));
	return toCsv(rows);
}
