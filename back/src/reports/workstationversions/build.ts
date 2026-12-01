/**
 * Workstation Versions: report logic. PURE: no I/O, no SQL, no PDF.
 * The legacy generic engine printed the procedure's rows as they came (no VB post-processing), so this
 * only formats each value for display. Money is summed in bigint units (toUnits), never Number.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import type { WorkstationversionsParams, WorkstationversionsRow } from './query';

/** One printed line, keyed like COLUMNS in pdf.ts. Every value is a display-ready string. */
export type WorkstationversionsLine = {
	machineName: string;
	stationDescription: string;
	versionNumber: string;
	loginTime: string;
	logoutTime: string;
};

export interface WorkstationversionsData {
	header: ReportHeader;
	lines: WorkstationversionsLine[];
}

/** The legacy screen still printed the date filters, but they don't filter anything: no range line. */
export function rangeLine(): string {
	return '';
}

/** One procedure row → one printed line. TODO(layout): legacy formats per column come from the catalog column specs. */
function toLine(row: WorkstationversionsRow): WorkstationversionsLine {
	return {
		machineName: row.MachineName ?? '',
		stationDescription: row.StationDescription ?? '',
		versionNumber: row.VersionNumber ?? '',
		loginTime: row.LoginTime ?? '',
		logoutTime: row.LogoutTime ?? '',
	};
}

export function buildWorkstationversionsData(rows: WorkstationversionsRow[], _params: WorkstationversionsParams, ctx: BuildContext): WorkstationversionsData {
	return {
		header: reportHeader(ctx, rangeLine()),
		lines: rows.map(toLine),
	};
}
