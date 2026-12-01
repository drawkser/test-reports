import { toCsv } from '../shared/csv';
import type { CheckLeaderData } from './build';

/** The framework always produces a CSV; for a cover sheet it only holds the QR payload. */
export function renderCheckLeaderCsv({ qrText }: CheckLeaderData): string {
	return toCsv([[qrText]]);
}
