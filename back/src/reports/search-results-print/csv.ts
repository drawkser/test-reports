import { toCsv } from '../shared/csv';
import type { SearchResultsData } from './build';

export function renderSearchResultsCsv({ header, lines }: SearchResultsData): string {
	return toCsv([[header.title], [], ...(lines.length ? lines.map((l) => [l]) : [['No records found.']])]);
}
