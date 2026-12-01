import { dailyCheckReport } from "./dailyCheckReport";
import { dailyLandTransferCollections } from "./dailyLandTransferCollections";
import { UNAVAILABLE_REPORTS } from "./unavailable";
import type { AvailableReport, ReportDefinition } from "./types";

/** Reports that can be generated from NXT. Add new implementations here. */
const AVAILABLE_REPORTS: AvailableReport[] = [dailyLandTransferCollections, dailyCheckReport];

/** Full catalog: implemented reports first, then the legacy reports that can't be generated yet. */
export const REPORTS: ReportDefinition[] = [...AVAILABLE_REPORTS, ...UNAVAILABLE_REPORTS];

const byId = new Map(REPORTS.map((r) => [r.id, r]));

export function getReport(id: string): ReportDefinition | undefined {
	return byId.get(id);
}
