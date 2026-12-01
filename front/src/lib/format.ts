import type { ParamDef } from "./api";

const LOCALE = "en-US";
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const dateFmt = new Intl.DateTimeFormat(LOCALE, { month: "short", day: "numeric", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat(LOCALE, {
	month: "short",
	day: "numeric",
	year: "numeric",
	hour: "numeric",
	minute: "2-digit",
});
const timeFmt = new Intl.DateTimeFormat(LOCALE, { hour: "numeric", minute: "2-digit" });
const numberFmt = new Intl.NumberFormat(LOCALE);

/** Parses YYYY-MM-DD as a local calendar date (no timezone shift). */
export function parseIsoDate(value: string): Date | null {
	const m = ISO_DATE.exec(value.trim());
	if (!m) return null;
	const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
	const date = new Date(y, mo - 1, d);
	if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
	return date;
}

export function toIsoDate(date: Date): string {
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** "2026-11-01" → "Nov 1, 2026". Non-date values are returned unchanged. */
export function formatDate(value: string): string {
	const date = parseIsoDate(value);
	return date ? dateFmt.format(date) : value;
}

/** Parses an API timestamp; timestamps without a zone are treated as UTC. */
export function parseTimestamp(value: string): Date | null {
	if (!value) return null;
	let text = value.trim();
	if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(text)) text = text.replace(" ", "T");
	if (/^\d{4}-\d{2}-\d{2}T[\d:.]+$/.test(text)) text += "Z";
	const date = new Date(text);
	return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value: string): string {
	const date = parseTimestamp(value);
	return date ? dateTimeFmt.format(date) : value;
}

export function formatTime(date: Date): string {
	return timeFmt.format(date);
}

export function formatNumber(value: number): string {
	return numberFmt.format(value);
}

const FROM_NAME = /^(from|start|begin)([_-]?date)?$/i;
const TO_NAME = /^(to|end|through|thru)([_-]?date)?$/i;

/** Finds the from/to pair among parameter names, if there is exactly one of each. */
export function findRange(names: string[]): { from: string; to: string } | null {
	const from = names.filter((n) => FROM_NAME.test(n));
	const to = names.filter((n) => TO_NAME.test(n));
	return from.length === 1 && to.length === 1 ? { from: from[0], to: to[0] } : null;
}

function humanize(name: string): string {
	const text = name.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Human-readable parameter summary, e.g. "Nov 1, 2026 – Nov 30, 2026".
 * Other parameters are appended as "Label: value".
 */
export function formatParams(params: Record<string, string>, defs: ParamDef[] = []): string {
	const entries = Object.entries(params).filter(([, v]) => v !== null && v !== undefined && String(v) !== "");
	if (entries.length === 0) return "None";

	const parts: string[] = [];
	const range = findRange(entries.map(([k]) => k));
	if (range) {
		const from = formatDate(String(params[range.from]));
		const to = formatDate(String(params[range.to]));
		parts.push(from === to ? from : `${from} – ${to}`);
	}

	for (const [name, raw] of entries) {
		if (range && (name === range.from || name === range.to)) continue;
		const def = defs.find((d) => d.name === name);
		const value = String(raw);
		const display = def?.options?.find((o) => o.value === value)?.label ?? formatDate(value);
		parts.push(`${def?.label ?? humanize(name)}: ${display}`);
	}
	return parts.join(" · ");
}

/** Shortens long IDs for table display: "3f2a9c1e…b7d4". */
export function truncateId(id: string): string {
	return id.length > 16 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}
