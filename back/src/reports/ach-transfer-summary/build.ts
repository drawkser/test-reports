/**
 * ACH Transfer Details By Vendor Report: report logic. PURE: no I/O, no SQL, no PDF.
 *
 * Legacy CLedgerACHReport.manipulateData() runs the very same loop for RPT_ACH_TRANSFER_SUMMARY and
 * RPT_ACH_TRANSFER_DETAILS; only the query order (vendor first, see query.sql) and the printed title
 * differ. So this reuses ../ach-transfer-details/build.ts as is. Consequences of the vendor-first order,
 * kept from legacy: a day is closed whenever the date changes, so the same date can get a "<day> Total:"
 * once per vendor run, and each day's vendor lines list every vendor seen so far ($0.00 for the others).
 * Each receipt's ACH amount is still counted once, so the daily totals add up to the report total.
 */
import { buildAchTransferData, type AchTransferData } from '../ach-transfer-details/build';
import type { BuildContext } from '../framework';
import type { DateRangeParams } from '../shared/params';
import type { AchTransferItemRow } from './query';

/** Legacy lblTitle for RPT_ACH_TRANSFER_SUMMARY (set in Generate; the catalog capitalizes "By"). */
export const BY_VENDOR_PRINTED_TITLE = 'ACH Transfer Details by Vendor Report';

export type { AchTransferData };

export function buildAchTransferByVendorData(rows: AchTransferItemRow[], params: DateRangeParams, ctx: BuildContext): AchTransferData {
	return buildAchTransferData(rows, params, ctx, BY_VENDOR_PRINTED_TITLE);
}
