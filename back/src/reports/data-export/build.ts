/**
 * Data Backup Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CDataBackupLog.vb manipulate(): one line per log entry, or "No matching records.".
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { DateRangeParams } from '../shared/params';
import type { BackupLogRow } from './query';

export interface BackupLogLine {
	/** Legacy Format(LogDate, "mm/dd/yyyy hh:nn"). */
	date: string;
	exportType: string;
	description: string;
	username: string;
	outputLocation: string;
}

export interface DataExportData {
	header: ReportHeader;
	lines: BackupLogLine[];
}

/** Legacy lblRange: "mm/dd/yyyy to mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)} to ${usDate(to)}`;
}

export function buildDataExportData(rows: BackupLogRow[], params: DateRangeParams, ctx: BuildContext): DataExportData {
	return {
		header: reportHeader(ctx, rangeLine(params)),
		lines: rows.map((row) => ({
			date: `${usDate(row.LoggedAt.slice(0, 10))} ${row.LoggedAt.slice(11, 16)}`,
			exportType: row.LogType ?? '',
			description: (row.Description ?? '').trim(),
			username: row.UserName ?? '',
			outputLocation: row.OutputLocation ?? '',
		})),
	};
}
