import type { Effort, Gap, ReportDefinition } from "../lib/api";
import { h, icon, nextId } from "../lib/dom";

/** Lookups shared by the build guide on a report page and the build roadmap. */
export interface GuideContext {
	gaps: Map<string, Gap>;
	reports: Map<string, ReportDefinition>;
}

type HeadingLevel = 2 | 3 | 4;
const heading = (level: number) => `h${Math.min(level, 6)}` as "h2" | "h3" | "h4" | "h5" | "h6";

const EFFORT_LABEL: Record<Effort, string> = { S: "Small", M: "Medium", L: "Large" };

export function effortLabel(effort: Effort): string {
	return `${EFFORT_LABEL[effort]} effort`;
}

/** Effort pill. `short` shows just "Small/Medium/Large" (the full text stays available to screen readers). */
export function effortBadge(effort: Effort, short = false): HTMLElement {
	return h(
		"span",
		{ class: `badge effort effort--${effort.toLowerCase()}`, title: effortLabel(effort) },
		h("span", { class: "effort__dot", "aria-hidden": "true" }),
		short ? h("span", null, EFFORT_LABEL[effort], h("span", { class: "sr-only" }, " effort")) : effortLabel(effort),
	);
}

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const roadmapHref = (gapId?: string) => (gapId ? `#/roadmap/${encodeURIComponent(gapId)}` : "#/roadmap");
export const reportHref = (id: string) => `#/reports/${encodeURIComponent(id)}`;

/** Plain-text paragraphs; blank lines in the source start a new paragraph. */
function prose(value: string): HTMLElement[] {
	return value
		.split(/\n\s*\n/)
		.map((p) => p.trim())
		.filter(Boolean)
		.map((p) => h("p", { class: "prose" }, p));
}

const LINKS_SHOWN = 8;

/** Links to reports; long lists show the first few and a button to reveal the rest. */
export function reportLinks(ids: string[], ctx: GuideContext): HTMLElement {
	const items = ids.map((id, i) => {
		const report = ctx.reports.get(id);
		return h(
			"li",
			{ hidden: i >= LINKS_SHOWN },
			h(
				"a",
				{ class: "linklist__link", href: reportHref(id) },
				h("span", { class: "linklist__title" }, report?.title ?? id),
				report?.category ? h("span", { class: "linklist__meta" }, report.category) : null,
			),
		);
	});
	const list = h("ul", { class: "linklist" }, ...items);
	if (ids.length <= LINKS_SHOWN) return list;

	const more = h("button", { type: "button", class: "btn btn--secondary btn--sm linklist__more" }, `Show all ${ids.length} reports`);
	more.addEventListener("click", () => {
		for (const li of items) li.hidden = false;
		more.remove();
		items[LINKS_SHOWN].querySelector("a")?.focus();
	});
	return h("div", { class: "linklist__wrap" }, list, more);
}

export interface GapCardOptions {
	/** Heading level of the gap title; its detail sections use the next level. */
	level: HeadingLevel;
	/** On a report page: that report (excluded from "other reports"), with its procedures. */
	report?: ReportDefinition;
	/** Roadmap only: rank and the largest blocked count, for the impact bar. */
	rank?: number;
	maxCount?: number;
	open?: boolean;
}

export interface GapCard {
	el: HTMLElement;
	toggle: HTMLButtonElement;
	setOpen(open: boolean): void;
}

/** Expandable explanation of one NXT gap. */
export function createGapCard(gap: Gap, ctx: GuideContext, options: GapCardOptions): GapCard {
	const { level, report, rank, maxCount } = options;
	const bodyId = nextId(`gap-${gap.id}`);
	const summaryId = `${bodyId}-summary`;
	const blocked = gap.reports.filter((id) => ctx.reports.has(id));
	const others = report ? blocked.filter((id) => id !== report.id) : blocked;
	const onRoadmap = rank !== undefined;

	const toggle = h(
		"button",
		{
			type: "button",
			class: "gap__toggle",
			"aria-expanded": "false",
			"aria-controls": bodyId,
			"aria-describedby": gap.summary ? summaryId : null,
		},
		icon("chevron", 16),
		onRoadmap ? h("span", { class: "gap__rank", "aria-hidden": "true" }, rank) : null,
		h("span", { class: "gap__title" }, gap.title),
	);

	const sectionLevel = heading(level + 1);
	const section = (label: string, ...content: (Node | null)[]) => {
		const items = content.filter((c): c is Node => c !== null);
		return items.length ? h("section", { class: "gap__section" }, h(sectionLevel, { class: "gap__label" }, label), ...items) : null;
	};

	const procedures = gap.id === "legacy-procedures" ? (report?.plan?.procedures ?? []) : [];
	const sections = [
		section("What it is", ...prose(gap.whatItIs)),
		section(report ? "Why this report needs it" : "Why reports need it", ...prose(gap.whyReportsNeedIt)),
		section("Where it lives in the legacy system", ...prose(gap.legacySource)),
		section("What NXT has today", ...prose(gap.nxtToday)),
		procedures.length
			? section("Procedures this report runs", h("ul", { class: "chips" }, ...procedures.map((p) => h("li", { class: "tag tag--mono" }, p))))
			: null,
		gap.howToImplement.length
			? section("How to add it to NXT", h("ol", { class: "steps" }, ...gap.howToImplement.map((step) => h("li", null, step))))
			: null,
		gap.openQuestions.length
			? section("Open questions", h("ul", { class: "questions" }, ...gap.openQuestions.map((q) => h("li", null, q))))
			: null,
		others.length
			? section(report ? `Other reports it blocks (${others.length})` : `Reports it blocks (${others.length})`, reportLinks(others, ctx))
			: null,
	].filter((s): s is HTMLElement => s !== null);

	const body = h(
		"div",
		{ class: "gap__body", id: bodyId, hidden: true },
		...(sections.length
			? sections
			: [h("p", { class: "gap__pending" }, icon("clock", 16), "The details of this gap are still being researched.")]),
	);

	let impact: HTMLElement | null = null;
	if (onRoadmap) {
		const pct = maxCount ? Math.max(4, Math.round((blocked.length / maxCount) * 100)) : 0;
		impact = h(
			"div",
			{ class: "gap__impact" },
			h("span", { class: "bar", "aria-hidden": "true" }, h("span", { class: "bar__fill", style: `width:${pct}%` })),
			h("span", { class: "gap__count" }, `Blocks ${plural(blocked.length, "report")}`),
		);
	}

	const el = h(
		"div",
		{ class: `gap${onRoadmap ? " gap--ranked" : ""}`, id: onRoadmap ? `gap-${gap.id}` : null, "data-gap": gap.id },
		h(
			"div",
			{ class: "gap__head" },
			h(heading(level), { class: "gap__heading" }, toggle),
			effortBadge(gap.effort, onRoadmap),
		),
		impact,
		gap.summary ? h("p", { class: "gap__summary", id: summaryId }, gap.summary) : null,
		!onRoadmap && others.length
			? h(
					"p",
					{ class: "gap__also" },
					h("a", { href: roadmapHref(gap.id) }, `Also blocks ${plural(others.length, "other report")}`, icon("chevron", 14)),
				)
			: null,
		body,
	);

	const setOpen = (open: boolean) => {
		toggle.setAttribute("aria-expanded", String(open));
		body.hidden = !open;
		el.classList.toggle("is-open", open);
	};
	toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
	if (options.open) setOpen(true);
	return { el, toggle, setOpen };
}

/** The "Build guide" card shown in place of the form on an unavailable report. */
export function createBuildGuide(def: ReportDefinition, ctx: GuideContext): HTMLElement {
	const plan = def.plan;
	const titleId = nextId("guide");
	const needs = plan?.needs ?? [];
	const known = needs.map((id) => ctx.gaps.get(id)).filter((g): g is Gap => !!g);
	const unknown = needs.filter((id) => !ctx.gaps.has(id));
	const steps = plan?.buildPlan ?? [];
	const procedures = plan?.procedures ?? [];
	// Procedures are shown inside the "legacy-procedures" gap; without that gap, list them on their own.
	const loneProcedures = procedures.length && !needs.includes("legacy-procedures") ? procedures : [];

	const section = (title: string, ...content: (Node | null | false)[]) =>
		h("section", { class: "guide__section" }, h("h3", { class: "guide__heading" }, title), ...content.filter((c): c is Node => !!c));

	const sections: HTMLElement[] = [];
	if (plan?.shows) sections.push(section("What this report does", ...prose(plan.shows)));
	if (known.length || unknown.length) {
		sections.push(
			section(
				"What's missing in NXT",
				h(
					"p",
					{ class: "guide__intro" },
					`${known.length + unknown.length === 1 ? "This gap has" : `These ${known.length + unknown.length} gaps have`} to be closed in NXT before the report can be built. Open one for the full explanation.`,
				),
				h(
					"div",
					{ class: "gaps" },
					...known.map((gap) => createGapCard(gap, ctx, { level: 4, report: def }).el),
					...unknown.map((id) => h("div", { class: "gap" }, h("div", { class: "gap__head" }, h("h4", { class: "gap__heading gap__title" }, id)))),
				),
			),
		);
	}
	if (loneProcedures.length) {
		sections.push(
			section("Procedures this report runs", h("ul", { class: "chips" }, ...loneProcedures.map((p) => h("li", { class: "tag tag--mono" }, p)))),
		);
	}
	if (steps.length) {
		sections.push(
			section(
				"Build plan",
				h("p", { class: "guide__intro" }, "Once the gaps above are closed, build the report in this order."),
				h("ol", { class: "steps steps--checklist" }, ...steps.map((step) => h("li", null, step))),
			),
		);
	}
	if (plan?.notes) {
		sections.push(h("aside", { class: "guide__note" }, icon("info", 16), h("div", null, h("strong", null, "Note. "), plan.notes)));
	}
	if (!sections.length) {
		sections.push(
			h("p", { class: "gap__pending guide__pending" }, icon("clock", 16), "The build guide for this report is still being researched."),
		);
	}

	return h(
		"section",
		{ class: "card guide", "aria-labelledby": titleId },
		h(
			"div",
			{ class: "guide__head" },
			h("span", { class: "guide__icon" }, icon("build", 20)),
			h(
				"div",
				{ class: "guide__headline" },
				h("p", { class: "guide__eyebrow" }, "Build guide"),
				h("h2", { class: "guide__reason", id: titleId }, def.unavailableReason || "This report is not yet available in NXT"),
				h(
					"div",
					{ class: "guide__facts" },
					plan ? effortBadge(plan.effort) : null,
					needs.length ? h("span", { class: "guide__fact" }, `Needs ${plural(needs.length, "gap")} closed`) : null,
					h("a", { class: "guide__fact guide__roadmap", href: roadmapHref() }, "View the build roadmap"),
				),
			),
		),
		...sections,
	);
}
