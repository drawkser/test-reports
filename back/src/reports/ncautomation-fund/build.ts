/**
 * NC Automation Fund: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CDalLedger.GetNCAutomationFundData (the formula per day) and CLedgerNCAutomationFundReport.vb
 * manipulateData() / monthEnd() / newLine(): one line per deposit day, a "TOTAL" line and two blank lines at
 * each month end, then "REPORT TOTAL".
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import { formatCurrency, toUnits } from '../shared/money';
import type { DateRangeParams } from '../shared/params';
import type { DepositDayRow } from './query';

/** Statutory constants, hard-coded in legacy Generate(). TODO(verify): still $25 per license and 10% with the business. */
const PER_LICENSE_DEDUCTION = toUnits('25');
const FUND_PERCENT = 10n;
/** Legacy .LessSuppRet = (.TotalDeposit - .LessTax) * 0.015 */
const SUPP_RET_PER_THOUSAND = 15n;

/** One printed line (day, month TOTAL or REPORT TOTAL). */
export interface AutomationFundLine {
	/** "mm/dd/yyyy" on day lines; '' on total lines. */
	depositDate: string;
	/** "TOTAL" / "REPORT TOTAL" (legacy BoldTotal), '' on day lines. */
	boldTotal: string;
	totalDeposit: string;
	lessTax: string;
	lessSuppRet: string;
	lessFloodplain: string;
	marriageLicenseCount: string;
	lessMarriages: string;
	totalSubject: string;
	automationFund: string;
}

/** A month: its day lines and its "TOTAL" line. */
export interface AutomationFundMonth {
	days: AutomationFundLine[];
	total: AutomationFundLine;
}

export interface AutomationFundData {
	header: ReportHeader;
	months: AutomationFundMonth[];
	reportTotal: AutomationFundLine;
}

/** Amounts of one line, exact (1/10000 units). Legacy CLedgerNCAutomationFundItem. */
interface Amounts {
	totalDeposit: bigint;
	lessTax: bigint;
	lessSuppRet: bigint;
	lessFloodplain: bigint;
	marriageLicenseCount: number;
	lessMarriages: bigint;
	totalSubject: bigint;
	automationFund: bigint;
}

const zero = (): Amounts => ({
	totalDeposit: 0n, lessTax: 0n, lessSuppRet: 0n, lessFloodplain: 0n,
	marriageLicenseCount: 0, lessMarriages: 0n, totalSubject: 0n, automationFund: 0n,
});

/** units * num / den, rounded half away from zero. TODO(verify): legacy used Double and Format(x, "currency"). */
function scale(units: bigint, num: bigint, den: bigint): bigint {
	const n = units * num;
	const half = den / 2n;
	return n >= 0n ? (n + half) / den : (n - half) / den;
}

/** Legacy GetNCAutomationFundData's final loop: the statutory formula for one day. */
function dayAmounts(row: DepositDayRow): Amounts {
	const totalDeposit = toUnits(row.TotalDeposit) - toUnits(row.LessEscrowCredit);
	const lessTax = toUnits(row.LessTax);
	const lessFloodplain = toUnits(row.LessFloodplain);
	const marriageLicenseCount = Number(row.MarriageLicenseCount);
	const lessMarriages = PER_LICENSE_DEDUCTION * BigInt(marriageLicenseCount);
	const lessSuppRet = scale(totalDeposit - lessTax, SUPP_RET_PER_THOUSAND, 1000n);
	const totalSubject = totalDeposit - lessTax - lessMarriages - lessSuppRet - lessFloodplain;
	const automationFund = scale(totalSubject, FUND_PERCENT, 100n);
	return { totalDeposit, lessTax, lessSuppRet, lessFloodplain, marriageLicenseCount, lessMarriages, totalSubject, automationFund };
}

function add(a: Amounts, b: Amounts): Amounts {
	return {
		totalDeposit: a.totalDeposit + b.totalDeposit,
		lessTax: a.lessTax + b.lessTax,
		lessSuppRet: a.lessSuppRet + b.lessSuppRet,
		lessFloodplain: a.lessFloodplain + b.lessFloodplain,
		marriageLicenseCount: a.marriageLicenseCount + b.marriageLicenseCount,
		lessMarriages: a.lessMarriages + b.lessMarriages,
		totalSubject: a.totalSubject + b.totalSubject,
		automationFund: a.automationFund + b.automationFund,
	};
}

/** Legacy newLine(): every amount as currency, the count as a number. */
function toLine(a: Amounts, depositDate: string, boldTotal = ''): AutomationFundLine {
	return {
		depositDate,
		boldTotal,
		totalDeposit: formatCurrency(a.totalDeposit),
		lessTax: formatCurrency(a.lessTax),
		lessSuppRet: formatCurrency(a.lessSuppRet),
		lessFloodplain: formatCurrency(a.lessFloodplain),
		marriageLicenseCount: String(a.marriageLicenseCount),
		lessMarriages: formatCurrency(a.lessMarriages),
		totalSubject: formatCurrency(a.totalSubject),
		automationFund: formatCurrency(a.automationFund),
	};
}

/** Legacy label: "mm/dd/yyyy - mm/dd/yyyy". TODO(layout): legacy never sets Label2, so it prints "Date Range". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} - ${usDate(to)}`;
}

export function buildAutomationFundData(rows: DepositDayRow[], params: DateRangeParams, ctx: BuildContext): AutomationFundData {
	const months: AutomationFundMonth[] = [];
	let reportTotal = zero(); // legacy objTotal
	let month = zero(); // legacy objMonth
	let days: AutomationFundLine[] = [];
	let currentMonth: string | undefined;

	// Legacy monthEnd(): print the month TOTAL and add it to the report total.
	// Quirk kept: objTotal never adds LessFloodplain, so REPORT TOTAL prints $0.00 for it.
	// TODO(verify): confirm with the business whether to fix this (it is a legacy bug).
	const monthEnd = () => {
		months.push({ days, total: toLine(month, '', 'TOTAL') });
		reportTotal = add(reportTotal, { ...month, lessFloodplain: 0n });
		month = zero();
		days = [];
	};

	for (const row of rows) {
		// Legacy compares Month() only (not the year); ranges are at most 366 days.
		const rowMonth = row.DepositDay.slice(5, 7);
		if (currentMonth !== undefined && rowMonth !== currentMonth) monthEnd();
		currentMonth = rowMonth;
		const day = dayAmounts(row);
		month = add(month, day);
		days.push(toLine(day, usDate(row.DepositDay)));
	}
	if (rows.length) monthEnd();

	return {
		header: reportHeader(ctx, rangeLine(params)),
		months,
		reportTotal: toLine(reportTotal, '', 'REPORT TOTAL'),
	};
}
