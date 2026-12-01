/**
 * Index Audit Report: report logic. PURE: no I/O, no SQL, no PDF.
 * Port of CLedgerIndexWorkAuditReport.vb Generate(): one line per indexed document (grouped by day in the layout)
 * with indexer, re-keyer, reviewer and the document's change audit text.
 */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import { usDate } from '../shared/dates';
import type { DateRangeParams } from '../shared/params';
import type { IndexWorkRow } from './query';

export interface IndexWorkLine {
	docNo: string;
	indexer: string;
	rekeyer: string;
	reviewer: string;
	/**
	 * Legacy: one line per IndexAudit row, "mm/dd/yyyy hh:mmAM/PM <field> before edit: '<old>', after edit: '<new>'".
	 * TODO(procedure): empty until the NXT snapshot diff exists (see query.sql).
	 */
	changeAudit: string[];
}

/** The documents of one day (legacy GroupHeader1 on Date). */
export interface IndexWorkDay {
	/** "mm/dd/yyyy" */
	date: string;
	lines: IndexWorkLine[];
}

export interface IndexWorkAuditData {
	header: ReportHeader;
	days: IndexWorkDay[];
	documentCount: number;
}

/** Legacy lblPeriod (applyParmsToADR): "mm/dd/yyyy-mm/dd/yyyy". */
export function rangeLine({ from, to }: DateRangeParams): string {
	return `${usDate(from)}-${usDate(to)}`;
}

export function buildIndexWorkAuditData(rows: IndexWorkRow[], params: DateRangeParams, ctx: BuildContext): IndexWorkAuditData {
	const days: IndexWorkDay[] = [];
	for (const row of rows) {
		const date = usDate(row.WorkDay);
		if (days.at(-1)?.date !== date) days.push({ date, lines: [] });
		days[days.length - 1].lines.push({
			docNo: row.DocNo ?? '',
			indexer: row.Indexer ?? '',
			rekeyer: row.Rekeyer ?? '',
			reviewer: row.Reviewer ?? '',
			changeAudit: row.ChangeAudit ? row.ChangeAudit.split('\n') : [],
		});
	}
	return { header: reportHeader(ctx, rangeLine(params)), days, documentCount: rows.length };
}
