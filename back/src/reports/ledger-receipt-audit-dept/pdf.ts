/**
 * Receipt Audit Report - Department: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 53, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { LedgerReceiptAuditDeptData, LedgerReceiptAuditDeptLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof LedgerReceiptAuditDeptLine }> = [
	{ field: 'changeDate', label: 'Change Date', widthPct: 11 },
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 9 },
	{ field: 'receiptItemId', label: 'Item', widthPct: 6, align: 'right' },
	{ field: 'station', label: 'Station', widthPct: 9 },
	{ field: 'userName', label: 'User', widthPct: 9 },
	{ field: 'tableChanged', label: 'Table', widthPct: 9 },
	{ field: 'fieldChanged', label: 'Field', widthPct: 11 },
	{ field: 'originalValue', label: 'Original Value', widthPct: 13 },
	{ field: 'newValue', label: 'New Value', widthPct: 13 },
	{ field: 'reason', label: 'Reason', widthPct: 10 },
];

export function renderLedgerReceiptAuditDeptPdf({ header, lines }: LedgerReceiptAuditDeptData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: [...COLUMNS],
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape', // TODO(layout): the catalog's PrintLayout
	});
}
