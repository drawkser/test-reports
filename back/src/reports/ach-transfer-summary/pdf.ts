/**
 * ACH Transfer Details By Vendor Report PDF: the same legacy ADRACHTransferSummaryReport layout as the
 * ACH Transfer Details Report (legacy used one designer for both), so the renderer is shared.
 * Positions and the legacy recordset order are documented in ../ach-transfer-details/pdf.ts.
 */
import { renderAchTransferPdf } from '../ach-transfer-details/pdf';
import type { AchTransferData } from './build';

export function renderAchTransferByVendorPdf(data: AchTransferData): Promise<Uint8Array> {
	return renderAchTransferPdf(data);
}
