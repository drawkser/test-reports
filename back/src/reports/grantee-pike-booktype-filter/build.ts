/**
 * Grantee Report - Pike, KY: same logic as the Grantee report (CLedgerPikeKyGranteeReport.vb manipulateData) with
 * the m_ReportType = RPT_GRANTEE_PIKE_BOOKTYPE_FILTER branch: mortgages print "     (<short grantor>)" after the grantee.
 */
import type { BuildContext } from '../framework';
import { buildGranteeData, type GranteeData } from '../grantee/build';
import type { GranteeItemRow } from '../grantee/query';
import type { PikeGranteeParams } from './query';

export function buildPikeGranteeData(rows: GranteeItemRow[], params: PikeGranteeParams, ctx: BuildContext): GranteeData {
	return buildGranteeData(rows, params, ctx, true);
}
