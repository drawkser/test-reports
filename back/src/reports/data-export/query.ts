import type { Connection } from 'mysql2/promise';
import type { ReportQuery } from '../framework';
import type { DateRangeParams } from '../shared/params';
import { runReportQuery, type SqlValue } from '../shared/sql';
import sql from './query.sql';

/** One backup log entry (legacy CDataBackupLogItem). */
export interface BackupLogRow {
	/** "YYYY-MM-DD HH:MM" */
	LoggedAt: string;
	LogType: string | null;
	Description: string | null;
	UserName: string | null;
	OutputLocation: string | null;
}

/** query.sql has no placeholders until gap:backup-log is closed (then: [from, to]). */
export function bindParams(_params: DateRangeParams): SqlValue[] {
	return [];
}

export function fetchRows(conn: Connection, params: DateRangeParams): Promise<BackupLogRow[]> {
	return runReportQuery<BackupLogRow>(conn, sql, bindParams(params));
}

export const query: ReportQuery<DateRangeParams, BackupLogRow> = { sql, bind: bindParams, fetch: fetchRows };
