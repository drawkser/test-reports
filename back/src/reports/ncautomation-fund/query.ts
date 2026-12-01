import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** Date range plus the legacy receiver filter ('' = all receivers). */
export type AutomationFundParams = DateRangeParams & { receiver: string };

/** One deposit day. DECIMAL sums arrive as exact strings. */
export interface DepositDayRow {
	/** "YYYY-MM-DD" */
	DepositDay: string;
	TotalDeposit: string | null;
	LessTax: string;
	LessFloodplain: string;
	/** COUNT sum: may arrive as a string ("3") from SUM(). */
	MarriageLicenseCount: string | number;
	LessEscrowCredit: string;
}

/** Values for the `?` placeholders of query.sql, in order (sub-query filter first, then the outer one). */
export function bindParams({ from, to, receiver }: AutomationFundParams): SqlValue[] {
	return [from, to, receiver, receiver, from, to, receiver, receiver];
}

export function fetchRows(conn: Connection, params: AutomationFundParams): Promise<DepositDayRow[]> {
	return runReportQuery<DepositDayRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<AutomationFundParams, DepositDayRow> = { sql, bind: bindParams, fetch: fetchRows };
