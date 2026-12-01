/**
 * Receipt Audit Report - Department (legacy RPT_LEDGER_RECEIPT_AUDIT_DEPT, catalog id 53).
 * Receipt audit report restricted to one department/location, for offices that split cashiering by
 * department. The legacy screen picks this variant (instead of report 30) when the workstation has a
 * department.
 *
 * Legacy: ctlLedgerReports.vb `Case RPT_LEDGER_RECEIPT_AUDIT` (line ~2235) calls the procedure as
 * `<SPName>(FromDate, ToDate, inDeptId, inLocId)` and prints the result with the generic table engine
 * (CCSControls ExecuteReport; no .Designer.vb layout, but first
 * ReportDataManipulation.AddSpacingReceiptAuditReport(dt, "ReceiptNumber", "DEPT")). The code names no
 * procedure: it is only the catalog SPName for report 53 (`CALL GetCCSReports()`, gap report-catalog).
 *
 * Gaps (data/gaps.json): report-catalog, legacy-procedures, receipt-audit-fields.
 * County: Deployed county is Gaston, NC: ask whether its workstations had a department set (departmentID
 * <> 0); otherwise Gaston used the plain Receipt Audit Report.
 *
 * Build plan: "Build guide" in the app (data/unavailable.json). Find what is left: grep -rn TODO <this folder>.
 * query.sql is a PLACEHOLDER (runs, returns no rows): its header says what is missing (TODO(procedure) / TODO(data)).
 * Files: query.sql (the SQL) → query.ts (row type, binding) → build.ts (logic) → pdf.ts / csv.ts (output).
 */
import { defineReport } from '../framework';
import { DATE_RANGE_PARAMS, parseDateRange } from '../shared/params';
import type { ParamDef } from '../types';
import { buildLedgerReceiptAuditDeptData } from './build';
import { renderLedgerReceiptAuditDeptCsv } from './csv';
import { renderLedgerReceiptAuditDeptPdf } from './pdf';
import { query, type LedgerReceiptAuditDeptParams } from './query';

/** Legacy screen inputs: the From/To dates plus the Department and Location dropdowns. */
const PARAMS: ParamDef[] = [
	...DATE_RANGE_PARAMS,
	// TODO(params): legacy passes the dropdowns' SelectedIndex (`_deptID = cboDepartment.SelectedIndex`), not an id,
	// and the procedure maps it. NXT RcvReceipts.DepartmentId/LocationId are ids, but NXT has no Departments/Locations
	// tables to list names, so these stay plain numbers until a lookup exists (then type 'select' with options).
	{ name: 'department', label: 'Department', type: 'number', required: true, description: 'Department id (legacy inDeptId)' },
	{ name: 'location', label: 'Location', type: 'number', required: true, description: 'Location id (legacy inLocId)' },
];

const isWholeNumber = (value: unknown) => /^\d+$/.test(String(value ?? ''));

function parseParams(body: unknown): LedgerReceiptAuditDeptParams | string {
	const range = parseDateRange(body);
	if (typeof range === 'string') return range;
	const { department, location } = (body ?? {}) as Record<string, unknown>;
	if (!isWholeNumber(department) || !isWholeNumber(location)) return '`department` and `location` must be whole numbers';
	return { ...range, department: String(department), location: String(location) };
}

export const ledgerReceiptAuditDeptReport = defineReport({
	meta: {
		id: 'ledger-receipt-audit-dept',
		title: 'Receipt Audit Report - Department',
		category: 'Receipts',
		description: 'Lists receipt changes for the selected department and location.',
		legacyName: 'Receipt Audit Report',
		formats: ['pdf', 'csv'],
		status: 'draft',
	},
	params: PARAMS,
	parseParams,
	query,
	build: buildLedgerReceiptAuditDeptData,
	summary: (data) => ({ rows: data.changeCount, totals: [] }),
	filename: ({ from, to }) => `ledger-receipt-audit-dept_${from}_${to}`,
	renderPdf: renderLedgerReceiptAuditDeptPdf,
	renderCsv: renderLedgerReceiptAuditDeptCsv,
});
