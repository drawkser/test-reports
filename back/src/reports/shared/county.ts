import type { Connection, RowDataPacket } from 'mysql2/promise';

/** County lines printed under the title of every legacy report (legacy m_CountyInfo). */
export interface CountyHeader {
	/** "ClerkName, ClerkTitle" (legacy lblRegisterName). */
	registerLine: string;
	/** "CountyName, State" (legacy lblCounty). */
	countyLine: string;
}

interface CountyRow extends RowDataPacket {
	Name: string | null;
	State: string | null;
	ClerkName: string | null;
	ClerkTitle: string | null;
}

/** Joins the non-blank parts with ", ". */
export function joinParts(...parts: (string | null | undefined)[]): string {
	return parts.filter((p): p is string => !!p && p.trim() !== '').join(', ');
}

/**
 * Loads the report header county info. NXT keeps it in `Counties`; like NXT's
 * CountyRepository.GetFirst, the first row is the county this installation serves.
 * The framework calls this for every report, so reports never query it themselves.
 */
export async function getCountyHeader(conn: Connection): Promise<CountyHeader> {
	const [[county]] = await conn.query<CountyRow[]>('SELECT Name, State, ClerkName, ClerkTitle FROM Counties ORDER BY Id LIMIT 1');
	return {
		registerLine: joinParts(county?.ClerkName, county?.ClerkTitle),
		countyLine: joinParts(county?.Name, county?.State),
	};
}
