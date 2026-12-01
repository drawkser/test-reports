const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date written as "YYYY-MM-DD" (rejects "2026-02-30"). */
export function isIsoDate(value: unknown): value is string {
	return typeof value === 'string' && ISO_DATE.test(value) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
}

/** "2026-11-01" → "11/01/2026" (legacy VB `Format(x, "mm/dd/yyyy")`). */
export function usDate(iso: string): string {
	return `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;
}
