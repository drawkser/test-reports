/**
 * Daily Receipts - Personnel Ledger: same logic as the station report (CLedgerDailyReceiptsReport.vb
 * getStationRS) with ReportType = drrPersonnel: groups by receiver instead of workstation.
 */
import { buildDailyReceiptsData, type DailyReceiptsData } from '../daily-station-receipts/build';
import type { DailyReceiptRow } from '../daily-station-receipts/query';
import type { BuildContext } from '../framework';
import type { PersonnelReceiptsParams } from './query';

export function buildPersonnelReceiptsData(rows: DailyReceiptRow[], params: PersonnelReceiptsParams, ctx: BuildContext): DailyReceiptsData {
	return buildDailyReceiptsData(rows, params, ctx, 'personnel');
}
