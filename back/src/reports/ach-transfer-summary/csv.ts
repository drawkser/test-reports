import { renderAchTransferCsv } from '../ach-transfer-details/csv';
import type { AchTransferData } from './build';

/** Same columns and totals as the ACH Transfer Details CSV (see ../ach-transfer-details/csv.ts), in vendor order. */
export function renderAchTransferByVendorCsv(data: AchTransferData): string {
	return renderAchTransferCsv(data);
}
