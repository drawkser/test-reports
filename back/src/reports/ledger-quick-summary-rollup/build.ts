/**
 * DRAFT. Rollup logic = the Ledger Quick Summary port with legacy IsRollup = True: no date column, no
 * "Daily Totals" records (see ../ledger-quick-summary/build.ts).
 */
import type { BuildContext } from '../framework';
import { buildQuickSummary, type QuickSummaryData } from '../ledger-quick-summary/build';
import type { QuickSummaryParams, QuickSummaryRow } from '../ledger-quick-summary/query';

export function buildQuickSummaryRollupData(rows: QuickSummaryRow[], params: QuickSummaryParams, ctx: BuildContext): QuickSummaryData {
	return buildQuickSummary(rows, params, ctx, true);
}
