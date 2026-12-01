/**
 * Ledger Summary Report - Rollup: the Ledger Summary logic (CLedgerReportSummary.vb manipulateData) with
 * m_Parms.IsRollup = True: no day breaks, no date column, no "Daily Totals".
 */
import type { BuildContext } from '../framework';
import { buildLedgerSummaryData, type LedgerSummaryData } from '../ledger-summary/build';
import type { LedgerSummaryRow } from '../ledger-summary/query';
import type { LedgerRollupParams } from './query';

export function buildLedgerRollupData(rows: LedgerSummaryRow[], params: LedgerRollupParams, ctx: BuildContext): LedgerSummaryData {
	return buildLedgerSummaryData(rows, params, ctx, true);
}
