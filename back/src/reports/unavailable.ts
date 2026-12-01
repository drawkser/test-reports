import gapsData from "./data/gaps.json";
import unavailableData from "./data/unavailable.json";
import type { Gap, UnavailableReport } from "./types";

/**
 * Legacy CCS Workstation ledger reports that can't be generated from NXT yet, each with a developer
 * build plan, plus the shared "gaps" (things missing in NXT) that block them.
 * Edit the content in ./data/unavailable.json and ./data/gaps.json.
 */
export const UNAVAILABLE_REPORTS = (unavailableData as Omit<UnavailableReport, "status">[]).map(
	(r): UnavailableReport => ({ ...r, status: "unavailable" }),
);

export const GAPS = gapsData as Gap[];
