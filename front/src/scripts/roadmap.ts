import { isAvailable, type Effort, type Gap, type ReportDefinition } from "../lib/api";
import { focusElement, h, icon, scrollToElement } from "../lib/dom";
import { createGapCard, effortBadge, plural, reportLinks, roadmapHref, type GapCard, type GuideContext } from "./build-guide";

export interface Roadmap {
	el: HTMLElement;
	/** Opens one gap and brings it into view. Returns false when the id is unknown. */
	reveal(gapId: string): boolean;
}

/** Quick wins that share what unblocks them: one gap, or nothing but their own (small) build. */
interface WinGroup {
	gap: Gap | null;
	reports: ReportDefinition[];
}

const EFFORT_RANK: Record<Effort, number> = { S: 0, M: 1, L: 2 };

/**
 * Quick wins: unavailable reports that a single small or medium gap stands between,
 * or whose own build is small. Grouped by that gap, cheapest and most rewarding first.
 */
function quickWins(reports: ReportDefinition[], ctx: GuideContext): WinGroup[] {
	const byGap = new Map<string, WinGroup>();
	const smallBuilds: WinGroup = { gap: null, reports: [] };
	for (const report of reports) {
		const plan = report.plan;
		if (isAvailable(report) || !plan) continue;
		const gap = plan.needs.length === 1 ? ctx.gaps.get(plan.needs[0]) : undefined;
		if (gap && gap.effort !== "L") {
			if (!byGap.has(gap.id)) byGap.set(gap.id, { gap, reports: [] });
			byGap.get(gap.id)!.reports.push(report);
		} else if (plan.effort === "S") {
			smallBuilds.reports.push(report);
		}
	}
	const groups = [...byGap.values()].sort(
		(a, b) => EFFORT_RANK[a.gap!.effort] - EFFORT_RANK[b.gap!.effort] || b.reports.length - a.reports.length || a.gap!.title.localeCompare(b.gap!.title),
	);
	if (smallBuilds.reports.length) groups.push(smallBuilds);
	for (const g of groups) g.reports.sort((a, b) => a.title.localeCompare(b.title));
	return groups;
}

export function createRoadmap(reports: ReportDefinition[], gaps: Gap[], ctx: GuideContext): Roadmap {
	const total = reports.length;
	const available = reports.filter(isAvailable).length;
	const blockedReports = total - available;
	const count = (g: Gap) => g.reports.filter((id) => ctx.reports.has(id)).length;
	const ranked = [...gaps].sort((a, b) => count(b) - count(a) || a.title.localeCompare(b.title));
	const maxCount = ranked.length ? count(ranked[0]) : 0;
	const wins = quickWins(reports, ctx);
	const winCount = wins.reduce((n, g) => n + g.reports.length, 0);
	const pct = total ? Math.round((available / total) * 100) : 0;

	const cards = new Map<string, GapCard>();
	const gapList = h(
		"ol",
		{ class: "gap-rank" },
		...ranked.map((gap, i) => {
			const card = createGapCard(gap, ctx, { level: 3, rank: i + 1, maxCount });
			cards.set(gap.id, card);
			return h("li", null, card.el);
		}),
	);

	const stat = (label: string, value: string, extra: Node | null = null) =>
		h("div", { class: "stat" }, h("dt", null, label), h("dd", null, value), extra);

	const winGroup = ({ gap, reports: group }: WinGroup) =>
		h(
			"li",
			{ class: "win" },
			h(
				"div",
				{ class: "win__head" },
				h(
					"h3",
					{ class: "win__title" },
					gap ? h("a", { href: roadmapHref(gap.id) }, `Close “${gap.title}”`) : "Small builds",
				),
				gap ? effortBadge(gap.effort) : effortBadge("S"),
				h("span", { class: "win__count" }, gap ? `Unblocks ${plural(group.length, "report")}` : `${plural(group.length, "report")}, small effort each`),
			),
			reportLinks(
				group.map((r) => r.id),
				ctx,
			),
		);

	const el = h(
		"div",
		{ class: "report-view roadmap" },
		h(
			"header",
			{ class: "page-head" },
			h("p", { class: "eyebrow" }, "Tools"),
			h("div", { class: "page-head__title" }, h("h1", { id: "roadmap-title" }, "Build roadmap")),
			h(
				"p",
				{ class: "lead" },
				"What NXT still lacks to bring every CCS Workstation report over, ranked by how many reports each gap unblocks. Open a gap for what it is, where it lives in the legacy system and how to add it to NXT.",
			),
		),
		h(
			"dl",
			{ class: "stats roadmap__stats" },
			stat(
				"Reports available",
				`${available} of ${total}`,
				h("span", { class: "progress", "aria-hidden": "true" }, h("span", { class: "progress__fill", style: `width:${pct}%` })),
			),
			stat("Gaps in NXT", String(gaps.length)),
			stat("Reports blocked", String(blockedReports)),
			stat("Quick wins", String(winCount)),
		),
		h(
			"section",
			{ class: "card", "aria-labelledby": "roadmap-gaps" },
			h(
				"div",
				{ class: "card__head" },
				h(
					"div",
					null,
					h("h2", { id: "roadmap-gaps" }, "Gaps by impact"),
					h("p", { class: "card__sub" }, "Closing the gaps at the top unblocks the most reports. Open one for the full build notes."),
				),
			),
			ranked.length
				? gapList
				: h("p", { class: "roadmap__empty" }, icon("check", 16), "No gaps are recorded. Every report in the catalog can be built from NXT."),
		),
		wins.length
			? h(
					"section",
					{ class: "card", "aria-labelledby": "roadmap-wins" },
					h(
						"div",
						{ class: "card__head" },
						h(
							"div",
							null,
							h("h2", { id: "roadmap-wins" }, "Quick wins"),
							h("p", { class: "card__sub" }, "Reports that only one small or medium gap stands between, or that are small to build on their own."),
						),
					),
					h("ul", { class: "wins" }, ...wins.map(winGroup)),
				)
			: null,
	);

	return {
		el,
		reveal(gapId) {
			const card = cards.get(gapId);
			if (!card) return false;
			card.setOpen(true);
			requestAnimationFrame(() => {
				scrollToElement(card.el);
				focusElement(card.toggle);
			});
			return true;
		},
	};
}
