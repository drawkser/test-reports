import { achDistributionReport } from "./ach-distribution";
import { achTransferDetailsReport } from "./ach-transfer-details";
import { achTransferSummaryReport } from "./ach-transfer-summary";
import { allchangesReport } from "./allchanges";
import { assessorActivityReport } from "./assessor-activity";
import { attorneyStampReport } from "./attorney-stamp";
import { automationCopiesReport } from "./automation-copies";
import { bulkPrintImagesReport } from "./bulk-print-images";
import { cardNoreaderReport } from "./card-noreader";
import { certifiedCopiesReport } from "./certified-copies";
import { continuousreceiptidReport } from "./continuousreceiptid";
import { countByDocTypeReport } from "./count-by-doc-type";
import { creditCardActivityReport } from "./credit-card-activity";
import { dailyCashdrawerReceiptsReport } from "./daily-cashdrawer-receipts";
import { dailyCheckReport } from "./daily-check-report";
import { dailyLandTransferCollections } from "./daily-land-transfer-collections";
import { dailyPersonnelReceiptsReport } from "./daily-personnel-receipts";
import { dailyStationReceiptsReport } from "./daily-station-receipts";
import { dataExportReport } from "./data-export";
import { deedOfConveyanceReport } from "./deedofconveyance";
import { depositReport } from "./deposit-report";
import { depositReportOrangeReport } from "./deposit-report-orange";
import { distrubutionByPayTypeReport } from "./distrubution-by-pay-type";
import { doctypesReport } from "./doctypes";
import { erecordingActivityReport } from "./erecording-activity";
import { erecordingActivityTotalsReport } from "./erecording-activity-totals";
import { feeDistributionSummaryReport } from "./fee-distribution-summary";
import { feedistributionAchReport } from "./feedistribution-ach";
import { feedistributionCardReport } from "./feedistribution-card";
import { granteeReport } from "./grantee";
import { granteePikeBooktypeFilterReport } from "./grantee-pike-booktype-filter";
import { huntFishReport } from "./hunt-fish";
import { indexAmountReport } from "./index-amount";
import { indexWorkAuditReport } from "./index-work-audit";
import { landInstrumentDetailsReport } from "./land-instrument-details";
import { ledgerDetailReport } from "./ledger-detail";
import { ledgerDocumentFlowReport } from "./ledger-document-flow";
import { ledgerFeeDistributionReport } from "./ledger-fee-distribution";
import { ledgerIndexRekeyDiffReport } from "./ledger-index-rekey-diff";
import { ledgerQuickSummaryReport } from "./ledger-quick-summary";
import { ledgerQuickSummaryRollupReport } from "./ledger-quick-summary-rollup";
import { ledgerReceiptAuditReport } from "./ledger-receipt-audit";
import { ledgerReceiptAuditDeptReport } from "./ledger-receipt-audit-dept";
import { ledgerReceiptAuditWitnessReport } from "./ledger-receipt-audit-witness";
import { ledgerReceiptVoidReport } from "./ledger-receipt-void";
import { ledgerSummaryReport } from "./ledger-summary";
import { ledgerSummaryRollupReport } from "./ledger-summary-rollup";
import { lrtnDeedsReport } from "./lrtn-deeds";
import { lrtnLiensReport } from "./lrtn-liens";
import { lrtnNcReport } from "./lrtn-nc";
import { lrtnTdReport } from "./lrtn-td";
import { munisReportOrangeReport } from "./munis-report-orange";
import { ncAutomationFundReport } from "./ncautomation-fund";
import { nelsondocstorageReport } from "./nelsondocstorage";
import { nelsonxferReport } from "./nelsonxfer";
import { payinCardReport } from "./payin-card";
import { payinErecReport } from "./payin-erec";
import { payinOfficeReport } from "./payin-office";
import { printUrqCheckCoverReport } from "./print-urq-check-cover";
import { receiptAchReport } from "./receipt-ach";
import { recordedPagesReport } from "./recorded-pages";
import { refundReport } from "./refund-report";
import { rejectionsReport } from "./rejections";
import { scanningReconciliationReport } from "./scanning-reconciliation";
import { searchResultsPrintReport } from "./search-results-print";
import { supplementalSummaryReport } from "./supplemental-summary";
import { transferReport } from "./transfer";
import { userWorkflowReport } from "./user-workflow";
import { vitalRecordRecordedCountReport } from "./vital-record-recorded-count";
import { workstationversionsReport } from "./workstationversions";
import type { DefinedReport } from "./framework";
import { GAPS, UNAVAILABLE_REPORTS as LEGACY_UNAVAILABLE } from "./unavailable";
import type { ReportDefinition } from "./types";

/**
 * Every report module, drafts included. Add each new report folder here once.
 * Only `meta.status: "ready"` modules are published; a draft stays listed as unavailable
 * (from data/unavailable.json) but can already be run through POST /reports/:id/debug.
 */
const REPORT_MODULES: DefinedReport[] = [
	// Ready (published)
	achTransferDetailsReport,
	achTransferSummaryReport,
	dailyCheckReport,
	dailyLandTransferCollections,
	receiptAchReport,
	// Drafts (listed as unavailable until meta.status is "ready")
	achDistributionReport,
	allchangesReport,
	assessorActivityReport,
	attorneyStampReport,
	automationCopiesReport,
	bulkPrintImagesReport,
	cardNoreaderReport,
	certifiedCopiesReport,
	continuousreceiptidReport,
	countByDocTypeReport,
	creditCardActivityReport,
	dailyCashdrawerReceiptsReport,
	dailyPersonnelReceiptsReport,
	dailyStationReceiptsReport,
	dataExportReport,
	deedOfConveyanceReport,
	depositReport,
	depositReportOrangeReport,
	distrubutionByPayTypeReport,
	doctypesReport,
	erecordingActivityReport,
	erecordingActivityTotalsReport,
	feeDistributionSummaryReport,
	feedistributionAchReport,
	feedistributionCardReport,
	granteeReport,
	granteePikeBooktypeFilterReport,
	huntFishReport,
	indexAmountReport,
	indexWorkAuditReport,
	landInstrumentDetailsReport,
	ledgerDetailReport,
	ledgerDocumentFlowReport,
	ledgerFeeDistributionReport,
	ledgerIndexRekeyDiffReport,
	ledgerQuickSummaryReport,
	ledgerQuickSummaryRollupReport,
	ledgerReceiptAuditReport,
	ledgerReceiptAuditDeptReport,
	ledgerReceiptAuditWitnessReport,
	ledgerReceiptVoidReport,
	ledgerSummaryReport,
	ledgerSummaryRollupReport,
	lrtnDeedsReport,
	lrtnLiensReport,
	lrtnNcReport,
	lrtnTdReport,
	munisReportOrangeReport,
	ncAutomationFundReport,
	nelsondocstorageReport,
	nelsonxferReport,
	payinCardReport,
	payinErecReport,
	payinOfficeReport,
	printUrqCheckCoverReport,
	recordedPagesReport,
	refundReport,
	rejectionsReport,
	scanningReconciliationReport,
	searchResultsPrintReport,
	supplementalSummaryReport,
	transferReport,
	userWorkflowReport,
	vitalRecordRecordedCountReport,
	workstationversionsReport,
];

const AVAILABLE_REPORTS = REPORT_MODULES.filter((r) => r.meta.status === "ready");
const availableIds = new Set(AVAILABLE_REPORTS.map((r) => r.id));

/** Legacy reports that can't be generated yet (a ready module replaces the entry with its id). */
const UNAVAILABLE_REPORTS = LEGACY_UNAVAILABLE.filter((r) => !availableIds.has(r.id));

/** Full catalog: implemented reports first, then the legacy reports that can't be generated yet. */
export const REPORTS: ReportDefinition[] = [...AVAILABLE_REPORTS, ...UNAVAILABLE_REPORTS];

const byId = new Map(REPORTS.map((r) => [r.id, r]));
const modulesById = new Map(REPORT_MODULES.map((r) => [r.id, r]));
if (modulesById.size !== REPORT_MODULES.length) throw new Error("Two report modules share the same meta.id");

export function getReport(id: string): ReportDefinition | undefined {
	return byId.get(id);
}

/** Any report module by id, draft or ready (for the debug endpoint). */
export function getReportModule(id: string): DefinedReport | undefined {
	return modulesById.get(id);
}

/** Gaps with the ids of the reports each one blocks (for the build roadmap). */
export const GAPS_WITH_REPORTS = GAPS.map((gap) => ({
	...gap,
	reports: UNAVAILABLE_REPORTS.filter((r) => r.plan.needs.includes(gap.id)).map((r) => r.id),
}));
