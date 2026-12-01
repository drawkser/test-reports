/** Print Check Leader Page: the page only carries the literal the check scanners recognize. */
import { reportHeader, type BuildContext, type ReportHeader } from '../framework';
import type { CheckLeaderRow } from './query';

export interface CheckLeaderData {
	header: ReportHeader;
	/** Legacy QR payload: "CCS Check Leader Page". */
	qrText: string;
}

export function buildCheckLeaderData(rows: CheckLeaderRow[], _params: unknown, ctx: BuildContext): CheckLeaderData {
	return { header: reportHeader(ctx, ''), qrText: rows[0]?.LeaderText ?? 'CCS Check Leader Page' };
}
