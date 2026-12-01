/**
 * Receipt Audit Report - Witness: PDF via the generic table engine (catalog reports had no .Designer.vb layout).
 * TODO(layout): labels, widths (%) and alignment below are placeholders; copy them from result set 2 of
 * `CALL GetCCSReports()` for report 54, and the orientation from its PrintLayout.
 */
import { renderGenericTablePdf, type GenericColumn } from '../shared/pdf/genericTable';
import type { LedgerReceiptAuditWitnessData, LedgerReceiptAuditWitnessLine } from './build';

/** Printed columns, in order. csv.ts prints the same list. */
export const COLUMNS: ReadonlyArray<GenericColumn & { field: keyof LedgerReceiptAuditWitnessLine }> = [
	{ field: 'changeDate', label: 'Change Date', widthPct: 10 },
	{ field: 'receiptNumber', label: 'Receipt #', widthPct: 9 },
	{ field: 'receiptItemId', label: 'Item', widthPct: 5, align: 'right' },
	{ field: 'station', label: 'Station', widthPct: 8 },
	{ field: 'userName', label: 'User', widthPct: 9 },
	{ field: 'witness', label: 'Witness', widthPct: 9 },
	{ field: 'tableChanged', label: 'Table', widthPct: 8 },
	{ field: 'fieldChanged', label: 'Field', widthPct: 10 },
	{ field: 'originalValue', label: 'Original Value', widthPct: 12 },
	{ field: 'newValue', label: 'New Value', widthPct: 12 },
	{ field: 'reason', label: 'Reason', widthPct: 8 },
];

export function renderLedgerReceiptAuditWitnessPdf({ header, lines }: LedgerReceiptAuditWitnessData): Promise<Uint8Array> {
	return renderGenericTablePdf({
		title: header.title,
		headerLines: [header.registerLine, header.countyLine, header.rangeLine],
		columns: [...COLUMNS],
		rows: lines,
		printedAt: header.printedAt,
		orientation: 'landscape', // TODO(layout): the catalog's PrintLayout
	});
}
